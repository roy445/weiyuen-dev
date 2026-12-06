import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import QRCode from "qrcode";
import { getDb } from "@/lib/db";
import { admins, adminBackupCodes } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { generateSecret, getOtpAuthUrl, verifyTotp, generateBackupCodes, hashBackupCode, BACKUP_CODE_COUNT } from "@/lib/totp";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";

// TOTP enrolment (redesign v7), inside the admin (requireAdmin-guarded).
//
// GET — start (or restart) enrolment: generate a fresh secret, store it
// as PENDING (totp_enabled stays false until the first code verifies)
// and return the otpauth URL, a QR data URL and the manual key. Refused
// when TOTP is already enabled (disable first, then re-enrol).
//
// POST { code } — finish enrolment: verify the code against the pending
// secret; on success set totp_enabled = true, replace any old backup
// codes with 10 fresh ones (only SHA-256 hashes stored) and return the
// plain codes ONCE. On failure 401 — this is post-login, so a wrong
// code does NOT count toward the login lockout. With no pending secret
// (e.g. setup never started) it also fails 401.
const schema = z.object({ code: z.string().trim().min(6).max(20) });

export async function GET(req: Request) {
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: t("security.unauthorized") }, { status: 401 }); }
  if (admin.totpEnabled) return NextResponse.json({ error: t("totp.alreadyEnabled") }, { status: 400 });
  const secret = generateSecret();
  await getDb().update(admins).set({ totpSecret: secret }).where(eq(admins.id, admin.id));
  const otpauthUrl = getOtpAuthUrl(secret, admin.email);
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl);
  return NextResponse.json({ otpauthUrl, qrDataUrl, manualKey: secret });
}

export async function POST(req: NextRequest) {
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: t("security.unauthorized") }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: t("totp.failed") }, { status: 400 });
  if (!admin.totpSecret || !verifyTotp(parsed.data.code, admin.totpSecret)) {
    return NextResponse.json({ error: t("totp.failed") }, { status: 401 });
  }
  const db = getDb();
  const codes = generateBackupCodes(BACKUP_CODE_COUNT);
  await db.update(admins).set({ totpEnabled: true }).where(eq(admins.id, admin.id));
  await db.delete(adminBackupCodes).where(eq(adminBackupCodes.adminId, admin.id));
  await db.insert(adminBackupCodes).values(codes.map((c) => ({ adminId: admin.id, codeHash: hashBackupCode(c) })));
  await logActivity(admin.id, "totp_enabled");
  return NextResponse.json({ ok: true, backupCodes: codes });
}
