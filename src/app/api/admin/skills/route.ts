import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { skills, skillCategories } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { skillSchema } from "@/lib/validation";
import { eq, desc } from "drizzle-orm";
export const dynamic = "force-dynamic";
export async function GET() { try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); } return NextResponse.json({ skills: await getDb().select().from(skills).orderBy(desc(skills.createdAt)) }); }
export async function POST(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = skillSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  let categoryId: string | null = null;
  if (parsed.data.categorySlug) { const [c] = await getDb().select().from(skillCategories).where(eq(skillCategories.slug, parsed.data.categorySlug)).limit(1); categoryId = c?.id ?? null; }
  const [row] = await getDb().insert(skills).values({ name: parsed.data.name, nameEn: parsed.data.nameEn || null, categoryId, level: parsed.data.level, descriptionZh: parsed.data.descriptionZh ?? null, descriptionEn: parsed.data.descriptionEn ?? null, isPublic: parsed.data.isPublic ?? true }).returning();
  await logActivity(admin.id, "skill_create", "skill", row.id, row.name);
  return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
}
export async function DELETE(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id"); if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await getDb().delete(skills).where(eq(skills.id, id)); await logActivity(admin.id, "skill_delete", "skill", id);
  return NextResponse.json({ ok: true });
}
