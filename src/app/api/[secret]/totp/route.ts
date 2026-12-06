import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq, and, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { admins, adminBackupCodes } from "@/lib/db/schema";
import { getPendingAdmin, markSessionTotpVerified, loginRateLimited, recordFailedLogin, clearLoginAttempts, logActivity } from "@/lib/auth";
import { verifyTotp, verifyBackupCode } from "@/lib/totp";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
import { getAdminLoginPath, matchesLoginPath, secretNotFoundJson } from "@/lib/admin-access";
export const dynamic = "force-dynamic";

// TOTP second step (redesign v7): POST /api/<ADMIN_LOGIN_PATH>/totp.
// The secret segment is checked FIRST, before any DB access: a wrong (or
// missing) secret answers 404 as if this route does not exist.
//
// Authenticates ONLY via getPendingAdmin() — the pending session cookie
// created by the password step. A fully verified session, or no session,
// cannot use this endpoint. Body is either { code } (6-digit TOTP from
// the authenticator app) or { backupCode } (one-time backup code).
// A valid code flips the pending session to verified, clears the login
// attempts, updates lastLoginAt and logs the login — only then is the
// login complete. A wrong code counts toward the SAME per-IP lockout
// counter as password failures (3 attempts / 30 min).
const schema = z.object({
  code: z.string().trim().max(20).optional(),
  backupCode: z.string().trim().max(20).optional(),
}).refine((v) => (v.code && !v.backupCode) || (!v.code && v.backupCode), { message: "Provide exactly one of code or backupCode." });

export async function POST(req: NextRequest, { params }: { params: { secret: string } }) {
  if (!matchesLoginPath(params.secret, getAdminLoginPath())) return secretNotFoundJson();
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  try {
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const key = `login:${ip}`;
    if (loginRateLimited(key)) return NextResponse.json({ error: t("login.rateLimited") }, { status: 429 });
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: t("login.invalid") }, { status: 400 });
    const pending = await getPendingAdmin();
    if (!pending) return NextResponse.json({ error: t("login.invalid") }, { status: 401 });
    const { admin, sessionId } = pending;
    let valid = false;
    if (parsed.data.code) {
      valid = admin.totpSecret ? verifyTotp(parsed.data.code, admin.totpSecret) : false;
    } else if (parsed.data.backupCode) {
      // Backup code: constant-time compare against the stored hashes of
      // UNUSED codes, then consume atomically — the UPDATE only flips a
      // row that is still unused, so a used code can never verify twice
      // (and a race between two requests consumes at most one).
      const db = getDb();
      const rows = await db.select().from(adminBackupCodes).where(and(eq(adminBackupCodes.adminId, admin.id), isNull(adminBackupCodes.usedAt)));
      const matchedHash = verifyBackupCode(parsed.data.backupCode, rows.map((r) => r.codeHash));
      if (matchedHash) {
        const [consumed] = await db.update(adminBackupCodes).set({ usedAt: new Date() }).where(and(eq(adminBackupCodes.codeHash, matchedHash), isNull(adminBackupCodes.usedAt))).returning();
        valid = !!consumed;
      }
    }
    if (!valid) { recordFailedLogin(key); return NextResponse.json({ error: t("login.invalid") }, { status: 401 }); }
    await markSessionTotpVerified(sessionId);
    clearLoginAttempts(key);
    await getDb().update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));
    await logActivity(admin.id, "login");
    return NextResponse.json({ ok: true });
  } catch (e) { console.error("totp error", e); return NextResponse.json({ error: t("login.error") }, { status: 500 }); }
}
