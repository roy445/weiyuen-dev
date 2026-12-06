import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { orders, orderMessages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { orderUpdateSchema } from "@/lib/validation";
import { canTransition, isValidDateString } from "@/lib/orders";
import { logAdminError } from "@/lib/error-log";
import { eq, desc } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";

export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/orders";

async function guard() { try { return await requireAdmin(); } catch { return null; } }

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  const messages = await db.select().from(orderMessages).where(eq(orderMessages.orderId, order.id)).orderBy(desc(orderMessages.createdAt)).limit(100);
  return NextResponse.json({ order, messages });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = orderUpdateSchema.safeParse({ ...body, id: params.id });
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, key: params.id, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const d = parsed.data;
  const db = getDb();
  try {
  const [order] = await db.select().from(orders).where(eq(orders.id, d.id)).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  // Status transitions are server-enforced (forward-only). Client-submitted
  // fields are not in the schema at all, so a locked order's contents can
  // never be edited through this endpoint.
  if (d.status && d.status !== order.status && !canTransition(order.status, d.status)) {
    return NextResponse.json({ error: `Cannot move an order from ${order.status} to ${d.status}.` }, { status: 409 });
  }
  // Dates must be real YYYY-MM-DD strings (or cleared).
  const norm = (v: string | null | undefined) => {
    if (v === undefined || v === "") return undefined;
    if (v === null) return null;
    return isValidDateString(v) ? v : "INVALID";
  };
  const startDate = norm(d.startDate);
  const estimatedDate = norm(d.estimatedDate);
  if (startDate === "INVALID" || estimatedDate === "INVALID") {
    return NextResponse.json({ error: "Invalid date." }, { status: 400 });
  }
  const patch: Partial<typeof orders.$inferInsert> = { updatedAt: new Date() };
  if (startDate !== undefined) patch.startDate = startDate;
  if (estimatedDate !== undefined) patch.estimatedDate = estimatedDate;
  if (d.internalNotes !== undefined) patch.internalNotes = d.internalNotes || null;
  if (d.status && d.status !== order.status) {
    patch.status = d.status;
    if (d.status === "delivered") patch.deliveredAt = new Date();
    if (d.status === "completed") patch.completedAt = new Date();
  }
  const [updated] = await db.update(orders).set(patch).where(eq(orders.id, d.id)).returning();
  await db.insert(orderMessages).values({
    orderId: d.id, direction: "system", kind: "status",
    subject: "Order updated",
    body: [
      d.status && d.status !== order.status ? `Status: ${order.status} → ${d.status}.` : "",
      startDate !== undefined ? `Start date: ${startDate ?? "cleared"}.` : "",
      estimatedDate !== undefined ? `Estimated date: ${estimatedDate ?? "cleared"}.` : "",
      d.internalNotes !== undefined ? "Internal notes updated." : "",
    ].filter(Boolean).join(" ") || "Order updated.",
    emailSent: false,
  }).catch(() => {});
  await logActivity(admin.id, "order_update", "order", d.id, d.status ?? "dates/notes");
  return NextResponse.json({ ok: true, order: updated });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, key: params.id, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not update order.", code: "E_DB_500" }, { status: 500 });
  }
}
