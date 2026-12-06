import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { services } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { serviceSchema } from "@/lib/validation";
import { logAdminError } from "@/lib/error-log";
import { eq, desc } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/services";
export async function GET() { const gate = adminGateResponse(); if (gate) return gate; try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); } return NextResponse.json({ services: await getDb().select().from(services).orderBy(desc(services.createdAt)) }); }
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  try {
    const [row] = await getDb().insert(services).values({ slug: parsed.data.slug, titleZh: parsed.data.titleZh, titleEn: parsed.data.titleEn, descriptionZh: parsed.data.descriptionZh ?? null, descriptionEn: parsed.data.descriptionEn ?? null, isPublic: parsed.data.isPublic ?? true }).returning();
    await logActivity(admin.id, "service_create", "service", row.id, row.slug);
    return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not create service.", code: "E_DB_500" }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id"); if (!id) return NextResponse.json({ error: "Missing id.", code: "E_VALIDATION_400" }, { status: 400 });
  try {
    await getDb().delete(services).where(eq(services.id, id)); await logActivity(admin.id, "service_delete", "service", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not delete service.", code: "E_DB_500" }, { status: 500 });
  }
}
