// Order / commission system — pure logic (no DB, no next/headers, no "use
// client"), so it is unit-testable and safe to import anywhere.
//
// Security model:
// - The invite token is 32 random bytes, base64url-encoded (43 chars,
//   ~256 bits of entropy — unguessable). Only its SHA-256 hash is stored;
//   the raw token exists only in the admin's one-time response and the
//   invite email. A guessed token reveals nothing: lookups are by hash
//   and invalid/expired tokens all return the same generic "not found".
// - Status machine (server-enforced, see canTransition / isOrderLocked):
//   invited → submitted (locked) → in_progress → delivered → completed.
//   The client form is only accepted while status is "invited" and the
//   link has not expired; the submit UPDATE is additionally guarded by
//   `WHERE status = 'invited'` so a double submit cannot reopen a lock.
// - No price/amount field exists anywhere in this system, by design.

import { randomBytes, createHash, timingSafeEqual } from "crypto";

export const ORDER_STATUSES = ["invited", "submitted", "in_progress", "delivered", "completed"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_PROJECT_TYPES = ["website", "ai", "other"] as const;
export type OrderProjectType = (typeof ORDER_PROJECT_TYPES)[number];

export const DEFAULT_ORDER_EXPIRY_DAYS = 7;
export const MIN_ORDER_EXPIRY_DAYS = 1;
export const MAX_ORDER_EXPIRY_DAYS = 30;

export type OrderLike = {
  status: string;
  expiresAt: Date | string | null;
};

/** A new, unguessable invite token (32 random bytes, URL-safe base64). */
export function generateOrderToken(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 hex of a token — the only form ever stored in the database. */
export function hashOrderToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Constant-time comparison of a presented token against a stored hash. */
export function orderTokenMatches(token: string, storedHash: string): boolean {
  const a = Buffer.from(hashOrderToken(token), "utf8");
  const b = Buffer.from(storedHash, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Invite links die at expiry — but only while still "invited". Once the
    client has submitted, the order is locked and the expiry no longer
    applies (the client keeps viewing the locked order via the same link). */
export function isOrderExpired(order: OrderLike, now = new Date()): boolean {
  if (order.status !== "invited") return false;
  if (!order.expiresAt) return true;
  return new Date(order.expiresAt).getTime() <= now.getTime();
}

/** The client form may only be submitted while invited and unexpired. */
export function canSubmitOrder(order: OrderLike, now = new Date()): boolean {
  return order.status === "invited" && !isOrderExpired(order, now);
}

/** Submitted and later orders are read-only/locked — for the client AND
    for the client-submitted fields in admin. Only dates, status and
    internal notes may still change. */
export function isOrderLocked(order: OrderLike): boolean {
  return order.status !== "invited";
}

/** Forward-only status transitions. The client submit is the only way
    invited → submitted; admin moves submitted → in_progress → delivered
    → completed. There is deliberately no way back: a delivered order that
    needs more work is a new order (see the draft revision conditions). */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  invited: ["submitted"],
  submitted: ["in_progress"],
  in_progress: ["delivered"],
  delivered: ["completed"],
  completed: [],
};

export function canTransition(from: string, to: string): boolean {
  if (!(ORDER_STATUSES as readonly string[]).includes(from) || !(ORDER_STATUSES as readonly string[]).includes(to)) return false;
  return TRANSITIONS[from as OrderStatus].includes(to as OrderStatus);
}

export function isOrderStatus(v: unknown): v is OrderStatus {
  return typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);
}

export function isOrderProjectType(v: unknown): v is OrderProjectType {
  return typeof v === "string" && (ORDER_PROJECT_TYPES as readonly string[]).includes(v);
}

/** Expiry timestamp for a new invite, `days` after `now`. Out-of-range
    values clamp to the allowed range (1–30 days). */
export function orderExpiryDate(days: number, now = new Date()): Date {
  const d = Number.isFinite(days) ? Math.floor(days) : DEFAULT_ORDER_EXPIRY_DAYS;
  const clamped = Math.min(MAX_ORDER_EXPIRY_DAYS, Math.max(MIN_ORDER_EXPIRY_DAYS, d));
  return new Date(now.getTime() + clamped * 86_400_000);
}

/** Parse the `order_link_expiry_days` setting value (a plain integer
    string). Anything invalid falls back to the 7-day default. */
export function parseExpiryDays(raw: string | null | undefined): number {
  if (!raw) return DEFAULT_ORDER_EXPIRY_DAYS;
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return DEFAULT_ORDER_EXPIRY_DAYS;
  return Math.min(MAX_ORDER_EXPIRY_DAYS, Math.max(MIN_ORDER_EXPIRY_DAYS, n));
}

/** A date string is valid when it is exactly YYYY-MM-DD and a real date. */
export function isValidDateString(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Public view of an order: everything the token holder may see. The
    token hash, internal notes and linked contact-message id are stripped
    here (and must never be selected into a public response). */
export function publicOrderView<T extends Record<string, unknown>>(order: T): Omit<T, "tokenHash" | "internalNotes" | "contactMessageId"> {
  const { tokenHash: _t, internalNotes: _n, contactMessageId: _c, ...rest } = order;
  return rest;
}
