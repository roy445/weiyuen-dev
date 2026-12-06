import { hash, verify } from "@node-rs/argon2";
import { createHash, randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { eq, and, gt, isNull } from "drizzle-orm";
import { getDb } from "./db";
import { admins, adminSessions } from "./db/schema";

export const SESSION_COOKIE = "weiyuen_admin_session";
export async function hashPassword(pw: string) { return hash(pw, { memoryCost: 19456, timeCost: 2, outputLen: 32, parallelism: 1 }); }
export async function verifyPassword(hashStr: string, pw: string) { try { return await verify(hashStr, pw); } catch { return false; } }
// Dummy Argon2id hash (P-02): when login finds no admin for the email, verify
// the supplied password against this hash anyway, so the response time does
// not reveal whether the email exists (user enumeration via timing). This is
// NOT a credential — it hashes a random string nobody knows or uses.
export const DUMMY_PASSWORD_HASH = "$argon2id$v=19$m=19456,t=2,p=1$8unUD+IbAGBhOJrK8QGlSg$BJsA8uvmb7QBGm9C+zOUz/+vjPocBUn33ZBc3xSiHcw";
function hashToken(t: string) { return createHash("sha256").update(t).digest("hex"); }

export async function createSession(adminId: string, opts?: { totpVerified?: boolean }) {
  const db = getDb();
  const token = randomBytes(32).toString("hex");
  const maxAge = Number(process.env.SESSION_MAX_AGE_SECONDS ?? 2592000);
  const expiresAt = new Date(Date.now() + maxAge * 1000);
  const h = headers();
  await db.insert(adminSessions).values({
    adminId, tokenHash: hashToken(token), expiresAt,
    // TOTP (redesign v7): a session created by the password step starts
    // UNVERIFIED when TOTP is enabled; only the TOTP verify endpoint
    // flips it to true. Callers that already completed both steps (or
    // an admin with TOTP off) pass totpVerified: true (the default).
    totpVerified: opts?.totpVerified ?? true,
    userAgent: h.get("user-agent") ?? undefined,
    ipAddress: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? undefined,
  });
  const c = cookies();
  c.set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge, expires: expiresAt });
  return token;
}

export async function getCurrentAdmin() {
  try {
    const token = cookies().get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const db = getDb();
    // TOTP (redesign v7): a session counts as logged in ONLY once its
    // second factor has verified — a pending (totp_verified = false)
    // session from the password step grants nothing here.
    const [s] = await db.select().from(adminSessions).where(and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, new Date()), isNull(adminSessions.revokedAt), eq(adminSessions.totpVerified, true))).limit(1);
    if (!s) return null;
    const [admin] = await db.select().from(admins).where(eq(admins.id, s.adminId)).limit(1);
    return admin ?? null;
  } catch { return null; }
}

/**
 * The pending-session counterpart of getCurrentAdmin(): the admin for a
 * session that is unexpired and unrevoked but has NOT yet passed TOTP.
 * Used ONLY by the TOTP verify endpoint — nowhere else may treat a
 * pending session as authenticated. Returns the session id too, so the
 * endpoint can flip that exact row to verified.
 */
export async function getPendingAdmin(): Promise<{ admin: typeof admins.$inferSelect; sessionId: string } | null> {
  try {
    const token = cookies().get(SESSION_COOKIE)?.value;
    if (!token) return null;
    const db = getDb();
    const [s] = await db.select().from(adminSessions).where(and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, new Date()), isNull(adminSessions.revokedAt), eq(adminSessions.totpVerified, false))).limit(1);
    if (!s) return null;
    const [admin] = await db.select().from(admins).where(eq(admins.id, s.adminId)).limit(1);
    if (!admin) return null;
    return { admin, sessionId: s.id };
  } catch { return null; }
}

/** Flip one pending session to TOTP-verified (second factor passed). */
export async function markSessionTotpVerified(sessionId: string) {
  await getDb().update(adminSessions).set({ totpVerified: true }).where(eq(adminSessions.id, sessionId));
}

export async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) throw new Error("UNAUTHORIZED");
  return admin;
}

export async function destroySession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) { try { await getDb().update(adminSessions).set({ revokedAt: new Date() }).where(eq(adminSessions.tokenHash, hashToken(token))); } catch { /* ignore */ } }
  cookies().set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function logActivity(adminId: string | null, action: string, entityType?: string, entityId?: string, detail?: string) {
  try {
    const { adminActivityLogs } = await import("./db/schema");
    await getDb().insert(adminActivityLogs).values({ adminId, action, entityType, entityId, detail, ipAddress: headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? undefined });
  } catch { /* logging must never break the request */ }
}

// In-memory login rate limiting (per process; sufficient for a single-admin site — see README).
const attempts = new Map<string, { count: number; resetAt: number }>();
export function loginRateLimited(key: string): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (rec && now > rec.resetAt) attempts.delete(key);
  const cur = attempts.get(key);
  const max = Number(process.env.LOGIN_MAX_ATTEMPTS ?? 3);
  return !!cur && cur.count >= max;
}
export function recordFailedLogin(key: string) {
  const now = Date.now();
  const lockMs = Number(process.env.LOGIN_LOCKOUT_MINUTES ?? 30) * 60_000;
  const rec = attempts.get(key);
  if (!rec || now > rec.resetAt) attempts.set(key, { count: 1, resetAt: now + lockMs });
  else rec.count += 1;
}
export function clearLoginAttempts(key: string) { attempts.delete(key); }
