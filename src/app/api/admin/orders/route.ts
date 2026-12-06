import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { orders, orderMessages, contactMessages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { orderCreateSchema } from "@/lib/validation";
import { generateOrderToken, hashOrderToken, orderExpiryDate, parseExpiryDays } from "@/lib/orders";
import { sendInviteEmail, orderUrlFor, emailConfigured } from "@/lib/email";
import { getSetting } from "@/lib/public-data";
import { logAdminError } from "@/lib/error-log";
import { eq, desc } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";

export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/orders";

async function guard() { try { return await requireAdmin(); } catch { return null; } }

export async function GET() { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const rows = await getDb().select().from(orders).orderBy(desc(orders.createdAt)).limit(200);
  return NextResponse.json({ orders: rows });
}

export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = orderCreateSchema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const d = parsed.data;
  const db = getDb();
  try {

  // Optional prefill from a contact message (Admin → Messages → create
  // invite). The message id must exist; its name/email are only a starting
  // point — the admin-supplied values win.
  let contactMessage: typeof contactMessages.$inferSelect | null = null;
  if (d.contactMessageId) {
    const [m] = await db.select().from(contactMessages).where(eq(contactMessages.id, d.contactMessageId)).limit(1);
    contactMessage = m ?? null;
    if (!contactMessage) return NextResponse.json({ error: "Contact message not found." }, { status: 404 });
  }

  const expiryDays = d.expiryDays ?? parseExpiryDays(await getSetting("order_link_expiry_days"));
  const locale = d.locale ?? "zh-TW";
  const token = generateOrderToken();
  const expiresAt = orderExpiryDate(expiryDays);
  const [order] = await db.insert(orders).values({
    tokenHash: hashOrderToken(token), clientName: d.clientName, clientEmail: d.clientEmail,
    locale, projectType: d.projectType ?? "website",
    contactMessageId: contactMessage?.id ?? null, expiresAt,
  }).returning();
  if (!order) {
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not create order.", code: "E_DB_500" }, { status: 500 });
  }

  // Send the invitation email from admin (default on; the admin can create
  // the link without sending by passing sendInvite: false). The raw token
  // is returned ONCE in this response and never stored anywhere.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const orderUrl = orderUrlFor(siteUrl, locale, token);
  let emailStatus: string = "not_sent";
  let emailSent = false;
  if (d.sendInvite !== false) {
    const from = (await getSetting("order_email_from")) || undefined;
    const result = await sendInviteEmail({
      to: d.clientEmail, clientName: d.clientName, locale, orderUrl, expiresAt, from,
    });
    emailSent = result.ok;
    emailStatus = result.ok ? "sent" : (result.reason === "provider_unset" ? "not_sent_provider_unset" : "failed");
    await db.update(orders).set({
      inviteEmailSentAt: result.ok ? new Date() : null, inviteEmailStatus: emailStatus,
    }).where(eq(orders.id, order.id)).catch(() => {});
  }
  await db.insert(orderMessages).values({
    orderId: order.id, direction: "system", kind: "invite",
    subject: "Invite created", body: `Invite link created for ${d.clientName} (${d.clientEmail}), expires ${expiresAt.toISOString().slice(0, 10)}. Email: ${emailStatus}.`,
    emailSent,
  }).catch(() => {});
  await logActivity(admin.id, "order_create", "order", order.id, `${d.clientName} <${d.clientEmail}>`);
  // The order exists even when the invite email fails — record the email
  // failure in the error log so it is visible in Admin → 錯誤記錄.
  if (emailStatus === "failed") {
    await logAdminError({ code: "E_EMAIL", detail: { route: ROUTE, key: order.id, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
  }
  return NextResponse.json({
    ok: true, id: order.id, orderUrl, expiresAt: expiresAt.toISOString(),
    emailSent, emailConfigured: emailConfigured((await getSetting("order_email_from")) || undefined),
  }, { status: 201 });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not create order.", code: "E_DB_500" }, { status: 500 });
  }
}
