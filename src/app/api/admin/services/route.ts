import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { services } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { serviceSchema } from "@/lib/validation";
import { eq, desc } from "drizzle-orm";
export const dynamic = "force-dynamic";
export async function GET() { try { await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); } return NextResponse.json({ services: await getDb().select().from(services).orderBy(desc(services.createdAt)) }); }
export async function POST(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  const [row] = await getDb().insert(services).values({ slug: parsed.data.slug, titleZh: parsed.data.titleZh, titleEn: parsed.data.titleEn, descriptionZh: parsed.data.descriptionZh ?? null, descriptionEn: parsed.data.descriptionEn ?? null, isPublic: parsed.data.isPublic ?? true }).returning();
  await logActivity(admin.id, "service_create", "service", row.id, row.slug);
  return NextResponse.json({ ok: true, id: row.id }, { status: 201 });
}
export async function DELETE(req: NextRequest) {
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const id = new URL(req.url).searchParams.get("id"); if (!id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
  await getDb().delete(services).where(eq(services.id, id)); await logActivity(admin.id, "service_delete", "service", id);
  return NextResponse.json({ ok: true });
}
