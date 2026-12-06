import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { orders, orderMessages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { generateOrderToken, hashOrderToken, orderExpiryDate, parseExpiryDays } from "@/lib/orders";
import { sendInviteEmail, orderUrlFor, emailConfigured } from "@/lib/email";
import { getSetting } from "@/lib/public-data";
import { eq } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";

export const dynamic = "force-dynamic";

// Regenerate an invite link: the old token hash is replaced, so the old
// link dies immediately. Only while "invited" — once the client has
// submitted, the link is their read-only view and must not be broken.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) { const gate = adminGateResponse(); if (gate) return gate;
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  const body = await req.json().catch(() => ({}));
  const sendInvite = body?.sendInvite !== false;
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.status !== "invited") {
    return NextResponse.json({ error: "Only an invited order can get a new link." }, { status: 409 });
  }
  const expiryDays = parseExpiryDays(await getSetting("order_link_expiry_days"));
  const token = generateOrderToken();
  const expiresAt = orderExpiryDate(expiryDays);
  const locale = (order.locale as "zh-TW" | "en") ?? "zh-TW";
  const [updated] = await db.update(orders).set({
    tokenHash: hashOrderToken(token), expiresAt, inviteEmailSentAt: null,
    inviteEmailStatus: "not_sent", updatedAt: new Date(),
  }).where(eq(orders.id, order.id)).returning();
  if (!updated) return NextResponse.json({ error: "Could not regenerate the link." }, { status: 500 });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const orderUrl = orderUrlFor(siteUrl, locale, token);
  let emailSent = false;
  let emailStatus = "not_sent";
  if (sendInvite) {
    const from = (await getSetting("order_email_from")) || undefined;
    const result = await sendInviteEmail({
      to: order.clientEmail, clientName: order.clientName, locale, orderUrl, expiresAt, from,
    });
    emailSent = result.ok;
    emailStatus = result.ok ? "sent" : (result.reason === "provider_unset" ? "not_sent_provider_unset" : "failed");
    await db.update(orders).set({
      inviteEmailSentAt: result.ok ? new Date() : null, inviteEmailStatus: emailStatus,
    }).where(eq(orders.id, order.id)).catch(() => {});
  }
  await db.insert(orderMessages).values({
    orderId: order.id, direction: "system", kind: "invite",
    subject: "Invite regenerated", body: `Invite link regenerated, expires ${expiresAt.toISOString().slice(0, 10)}. Email: ${emailStatus}.`,
    emailSent,
  }).catch(() => {});
  await logActivity(admin.id, "order_regenerate", "order", order.id, `expires ${expiresAt.toISOString().slice(0, 10)}`);
  return NextResponse.json({
    ok: true, orderUrl, expiresAt: expiresAt.toISOString(), emailSent,
    emailConfigured: emailConfigured((await getSetting("order_email_from")) || undefined),
  });
}
