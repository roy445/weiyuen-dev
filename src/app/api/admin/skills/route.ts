import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { skills, skillCategories } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { skillSchema } from "@/lib/validation";
import { logAdminError } from "@/lib/error-log";
import { eq, desc } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/skills";
export async function GET() { const gate = adminGateResponse(); if (gate) return gate; try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); } return NextResponse.json({ skills: await getDb().select().from(skills).orderBy(desc(skills.createdAt)) }); }
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = skillSchema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  try {
    let categoryId: string | null = null;
    if (parsed.data.categorySlug) { const [c] = await getDb().select().from(skillCategories).where(eq(skillCategories.slug, parsed.data.categorySlug)).limit(1); categoryId = c?.id ?? null; }
    const [row] = await getDb().insert(skills).values({ name: parsed.data.name, nameEn: parsed.data.nameEn || null, categoryId, level: parsed.data.level, descriptionZh: parsed.data.descriptionZh ?? null, descriptionEn: parsed.data.descriptionEn ?? null, isPublic: parsed.data.isPublic ?? true }).returning();
    await logActivity(admin.id, "skill_create", "skill", row.id, row.name);
    return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not create skill.", code: "E_DB_500" }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id"); if (!id) return NextResponse.json({ error: "Missing id.", code: "E_VALIDATION_400" }, { status: 400 });
  try {
    await getDb().delete(skills).where(eq(skills.id, id)); await logActivity(admin.id, "skill_delete", "skill", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not delete skill.", code: "E_DB_500" }, { status: 500 });
  }
}
