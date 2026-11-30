import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { analyticsEvents } from "@/lib/db/schema";
import { z } from "zod";
import { and, eq, gte } from "drizzle-orm";
export const dynamic = "force-dynamic";
const schema = z.object({ path: z.string().max(500), anonId: z.string().max(64), deviceType: z.enum(["mobile", "tablet", "desktop"]).optional(), referrerType: z.string().max(100).optional(), projectId: z.string().uuid().optional() });
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
    const d = parsed.data;
    if (d.path.startsWith("/admin") || d.path.startsWith("/api")) return NextResponse.json({ ok: true });
    const dedupMin = Number(process.env.ANALYTICS_DEDUP_MINUTES ?? 30);
    const since = new Date(Date.now() - dedupMin * 60_000);
    const db = getDb();
    const [existing] = await db.select({ id: analyticsEvents.id }).from(analyticsEvents).where(and(eq(analyticsEvents.anonId, d.anonId), eq(analyticsEvents.path, d.path), gte(analyticsEvents.createdAt, since))).limit(1);
    if (existing) return NextResponse.json({ ok: true, deduped: true });
    await db.insert(analyticsEvents).values({ anonId: d.anonId, path: d.path, projectId: d.projectId, deviceType: d.deviceType, referrerType: d.referrerType?.slice(0, 50) });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ ok: true }); } // analytics must never break the site
}
