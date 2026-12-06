import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { loginSchema } from "@/lib/validation";
import { verifyPassword, createSession, loginRateLimited, recordFailedLogin, clearLoginAttempts, logActivity, DUMMY_PASSWORD_HASH } from "@/lib/auth";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
import { getAdminLoginPath, matchesLoginPath, secretNotFoundJson } from "@/lib/admin-access";
export const dynamic = "force-dynamic";
// Hidden login API (redesign v7): POST /api/<ADMIN_LOGIN_PATH>/login.
// The secret segment is checked FIRST, before any DB access: a wrong (or
// missing) secret answers 404 as if this route does not exist.
//
// PASSWORD FIRST, TOTP SECOND: after the password check succeeds, an
// admin with TOTP enabled gets a pending session and a
// { ok: false, totpRequired: true } challenge instead of a full session;
// the second factor is verified at /api/<ADMIN_LOGIN_PATH>/totp, which
// flips the pending session to verified.
export async function POST(req: NextRequest, { params }: { params: { secret: string } }) {
  if (!matchesLoginPath(params.secret, getAdminLoginPath())) return secretNotFoundJson();
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  try {
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const key = `login:${ip}`;
    if (loginRateLimited(key)) return NextResponse.json({ error: t("login.rateLimited") }, { status: 429 });
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: t("login.invalid") }, { status: 400 });
    const db = getDb();
    const [admin] = await db.select().from(admins).where(eq(admins.email, parsed.data.email.toLowerCase())).limit(1);
    // Unknown email: still run a real Argon2id verify against the dummy hash
    // (P-02) so timing does not reveal whether the email exists.
    const ok = admin ? await verifyPassword(admin.passwordHash, parsed.data.password) : await verifyPassword(DUMMY_PASSWORD_HASH, parsed.data.password);
    if (!ok || !admin) { recordFailedLogin(key); return NextResponse.json({ error: t("login.invalid") }, { status: 401 }); }
    // --- TOTP HOOK (redesign v7, TOTP worker) ---
    // Password verified. If this admin has TOTP enabled, do NOT create
    // a full session yet: create a PENDING session (totp_verified =
    // false) and ask for the second factor. Attempts are NOT cleared and
    // lastLoginAt is NOT updated until the TOTP code verifies — the
    // login is not complete. If TOTP is off, fall through to the
    // password-only session exactly as before.
    if (admin.totpEnabled) {
      await createSession(admin.id, { totpVerified: false });
      return NextResponse.json({ ok: false, totpRequired: true });
    }
    clearLoginAttempts(key);
    await createSession(admin.id, { totpVerified: true });
    await db.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));
    await logActivity(admin.id, "login");
    return NextResponse.json({ ok: true });
  } catch (e) { console.error("login error", e); return NextResponse.json({ error: t("login.error") }, { status: 500 }); }
}
