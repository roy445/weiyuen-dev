import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { contactMessages, analyticsDailyStats } from "@/lib/db/schema";
import { contactSchema } from "@/lib/validation";
import { publicId } from "@/lib/utils";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";
const bucket = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now(); const rec = bucket.get(ip);
  if (rec && now > rec.resetAt) bucket.delete(ip);
  const cur = bucket.get(ip);
  const max = Number(process.env.CONTACT_RATE_LIMIT_PER_HOUR ?? 10);
  if (cur && cur.count >= max) return true;
  bucket.set(ip, { count: (cur?.count ?? 0) + 1, resetAt: now + 3_600_000 });
  return false;
}
export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin");
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (origin && site && !origin.startsWith(site) && !origin.startsWith("http://localhost") && !origin.startsWith("http://127.0.0.1")) {
      return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
    }
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (rateLimited(ip)) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    // Honeypot field is named "website" in the form.
    if (typeof body.website === "string" && body.website.length > 0) {
      return NextResponse.json({ ok: true, id: "received" }); // silently accept spam-looking submissions
    }
    const parsed = contactSchema.safeParse({ ...body, honeypot: "" });
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
    const d = parsed.data;
    const db = getDb();
    const id = publicId();
    await db.insert(contactMessages).values({
      publicId: id, name: d.name, email: d.email, type: d.type,
      projectName: d.projectName || null, budget: d.budget || null, timeline: d.timeline || null,
      details: d.details, ipAddress: ip, userAgent: headers().get("user-agent") ?? undefined,
    });
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(analyticsDailyStats).values({ date: today, contactSubmissions: 1 }).onConflictDoUpdate({ target: analyticsDailyStats.date, set: { contactSubmissions: sql`${analyticsDailyStats.contactSubmissions} + 1` } }).catch(() => {});
    const webhook = process.env.NOTIFY_WEBHOOK_URL;
    if (webhook) { fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `New contact message ${id} (${d.type}) from ${d.name}` }) }).catch(() => {}); }
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (e) {
    console.error("contact error", e);
    return NextResponse.json({ error: "Could not save your message. Please try again later." }, { status: 500 });
  }
}
