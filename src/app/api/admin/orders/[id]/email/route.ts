import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { orders, orderMessages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { orderEmailSchema } from "@/lib/validation";
import { sendClientUpdateEmail } from "@/lib/email";
import { getSetting } from "@/lib/public-data";
import { eq } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, { zh: string; en: string }> = {
  invited: { zh: "等待填寫", en: "Waiting for details" },
  submitted: { zh: "已送出", en: "Submitted" },
  in_progress: { zh: "進行中", en: "In progress" },
  delivered: { zh: "已交付", en: "Delivered" },
  completed: { zh: "已完成", en: "Completed" },
};

// Admin emails the client from the order page (questions / updates).
// The message is stored in order_messages either way; when the email
// provider is unset the API still returns ok with emailSent: false so the
// admin knows to contact the client another way.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) { const gate = adminGateResponse(); if (gate) return gate;
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = orderEmailSchema.safeParse({ ...body, id: params.id });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const d = parsed.data;
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, d.id)).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const locale = (order.locale as "zh-TW" | "en") ?? "zh-TW";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  // The client link needs the raw token, which is NOT stored — so the
  // email points at the contact page instead of a dead link. The order
  // page itself is reached from the original invite link the client has.
  // (Regenerating a token for a submitted order would break their view.)
  const orderUrl = siteUrl ? `${siteUrl.replace(/\/+$/, "")}/${locale}/contact` : `/${locale}/contact`;
  const from = (await getSetting("order_email_from")) || undefined;
  const result = await sendClientUpdateEmail({
    to: order.clientEmail, clientName: order.clientName, locale, orderUrl,
    subject: d.subject, message: d.message, from,
    startDate: d.includeDates ? (order.startDate ?? null) : null,
    estimatedDate: d.includeDates ? (order.estimatedDate ?? null) : null,
    statusLabel: d.includeDates ? (STATUS_LABEL[order.status]?.[locale === "zh-TW" ? "zh" : "en"] ?? order.status) : null,
  });
  await db.insert(orderMessages).values({
    orderId: order.id, direction: "admin_to_client", kind: "question",
    subject: d.subject, body: d.message,
    emailSent: result.ok, emailError: result.ok ? null : (result.reason ?? "unknown"),
  }).catch(() => {});
  await logActivity(admin.id, "order_email", "order", order.id, result.ok ? "sent" : `not sent (${result.reason ?? "unknown"})`);
  return NextResponse.json({ ok: true, emailSent: result.ok, reason: result.ok ? undefined : result.reason });
}
