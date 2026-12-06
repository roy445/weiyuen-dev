import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { admins, adminBackupCodes } from "@/lib/db/schema";
import { requireAdmin, verifyPassword, logActivity } from "@/lib/auth";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";

// POST /api/admin/totp/disable { password } — turn TOTP off.
// The password must verify first (Argon2id): this is the recovery path
// when the authenticator app is lost but the password is still known.
// Clears the secret, disables TOTP and deletes all backup codes, so a
// stale code can never be used after disable.
const schema = z.object({ password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: t("security.unauthorized") }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: t("totp.disableFailed") }, { status: 400 });
  if (!(await verifyPassword(admin.passwordHash, parsed.data.password))) {
    return NextResponse.json({ error: t("totp.disableFailed") }, { status: 401 });
  }
  const db = getDb();
  await db.update(admins).set({ totpEnabled: false, totpSecret: null }).where(eq(admins.id, admin.id));
  await db.delete(adminBackupCodes).where(eq(adminBackupCodes.adminId, admin.id));
  await logActivity(admin.id, "totp_disabled");
  return NextResponse.json({ ok: true });
}
