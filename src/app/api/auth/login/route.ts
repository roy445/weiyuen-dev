import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { loginSchema } from "@/lib/validation";
import { verifyPassword, createSession, loginRateLimited, recordFailedLogin, clearLoginAttempts, logActivity, DUMMY_PASSWORD_HASH } from "@/lib/auth";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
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
    clearLoginAttempts(key);
    await createSession(admin.id);
    await db.update(admins).set({ lastLoginAt: new Date() }).where(eq(admins.id, admin.id));
    await logActivity(admin.id, "login");
    return NextResponse.json({ ok: true });
  } catch (e) { console.error("login error", e); return NextResponse.json({ error: t("login.error") }, { status: 500 }); }
}
