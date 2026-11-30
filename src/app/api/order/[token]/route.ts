import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { orders, orderMessages } from "@/lib/db/schema";
import { orderFormSchema } from "@/lib/validation";
import { getOrderByToken, getSetting } from "@/lib/public-data";
import { canSubmitOrder, publicOrderView } from "@/lib/orders";
import { sendSubmittedNoticeEmail } from "@/lib/email";
import { eq, and } from "drizzle-orm";

export const dynamic = "force-dynamic";

// Rate limit: per IP and per token (a token is single-use for submit, but
// the limit stops guessing/brute-force probing of the submit endpoint).
const bucket = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, max: number): boolean {
  const now = Date.now();
  const rec = bucket.get(key);
  if (rec && now > rec.resetAt) bucket.delete(key);
  const cur = bucket.get(key);
  if (cur && cur.count >= max) return true;
  bucket.set(key, { count: (cur?.count ?? 0) + 1, resetAt: now + 3_600_000 });
  return false;
}

function badOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return Boolean(origin && site && !origin.startsWith(site) && !origin.startsWith("http://localhost") && !origin.startsWith("http://127.0.0.1"));
}

// Public token lookup. Invalid, expired and missing orders all return the
// same generic 404 — a guessed token reveals nothing about any order.
export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const order = await getOrderByToken(decodeURIComponent(params.token ?? ""));
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const view = publicOrderView(order);
  return NextResponse.json({ order: { ...view, expired: order.status === "invited" && order.expiresAt.getTime() <= Date.now() } });
}

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  try {
    if (badOrigin(req)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const token = decodeURIComponent(params.token ?? "");
    if (rateLimited(`ip:${ip}`, Number(process.env.ORDER_RATE_LIMIT_PER_HOUR ?? 10))) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }
    if (rateLimited(`token:${token}`, 5)) {
      return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    }
    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    // Honeypot field is named "website" in the form.
    if (typeof body.website === "string" && body.website.length > 0) {
      return NextResponse.json({ ok: true }); // silently accept spam-looking submissions
    }
    const parsed = orderFormSchema.safeParse({ ...body, honeypot: "" });
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
    const d = parsed.data;
    const order = await getOrderByToken(token);
    // Same generic 404 for unknown tokens — but a valid token whose order
    // is already submitted/locked (or expired) is a 409: the client already
    // holds a real link, and the distinction tells them the order is done.
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (!canSubmitOrder(order)) {
      return NextResponse.json({ error: "This order has already been submitted or the link has expired." }, { status: 409 });
    }
    const db = getDb();
    // Atomic lock: the UPDATE only applies while status is still "invited".
    // If two submits race, only one wins; the other sees 0 rows → 409.
    const [updated] = await db.update(orders).set({
      clientName: d.clientName, clientEmail: d.clientEmail, projectType: d.projectType,
      projectTitle: d.projectTitle || null, description: d.description,
      requirements: d.requirements || null, referenceLinks: d.referenceLinks || null,
      desiredDate: d.desiredDate || null, status: "submitted", submittedAt: new Date(),
      updatedAt: new Date(),
    }).where(and(eq(orders.id, order.id), eq(orders.status, "invited"))).returning();
    if (!updated) return NextResponse.json({ error: "This order has already been submitted or the link has expired." }, { status: 409 });

    await db.insert(orderMessages).values({
      orderId: order.id, direction: "system", kind: "submit",
      subject: "Order submitted", body: `Order submitted by ${d.clientName} (${d.clientEmail}).`, emailSent: false,
    }).catch(() => {});

    // Notify Wei: email (graceful when the provider is unset) + webhook.
    const notifyEmail = (await getSetting("contact_email")) ?? undefined;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    const adminUrl = siteUrl ? `${siteUrl.replace(/\/+$/, "")}/admin/orders/${order.id}` : `/admin/orders/${order.id}`;
    let emailSent = false;
    if (notifyEmail) {
      const from = (await getSetting("order_email_from")) || undefined;
      const r = await sendSubmittedNoticeEmail({
        to: notifyEmail, clientName: d.clientName, clientEmail: d.clientEmail,
        locale: (order.locale as "zh-TW" | "en") ?? "zh-TW", orderUrl: adminUrl, projectTitle: d.projectTitle || null, from,
      });
      emailSent = r.ok;
    }
    await db.update(orderMessages).set({ emailSent }).where(and(eq(orderMessages.orderId, order.id), eq(orderMessages.kind, "submit"))).catch(() => {});
    const webhook = process.env.NOTIFY_WEBHOOK_URL;
    if (webhook) {
      fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `New order submitted by ${d.clientName} (${d.clientEmail})` }) }).catch(() => {});
    }
    return NextResponse.json({ ok: true, emailSent }, { status: 200 });
  } catch (e) {
    console.error("order submit error", e);
    return NextResponse.json({ error: "Could not submit your order. Please try again later." }, { status: 500 });
  }
}
