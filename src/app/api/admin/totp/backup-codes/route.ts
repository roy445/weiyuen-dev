import { NextResponse } from "next/server";
import { eq, and, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { adminBackupCodes } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { generateBackupCodes, hashBackupCode, BACKUP_CODE_COUNT } from "@/lib/totp";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";

// POST /api/admin/totp/backup-codes — regenerate the 10 backup codes.
// Old UNUSED codes are deleted (they stop working immediately); used
// codes stay as spent records. The new plain codes are returned ONCE.
export async function POST(req: Request) {
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: t("security.unauthorized") }, { status: 401 }); }
  if (!admin.totpEnabled) return NextResponse.json({ error: t("totp.notEnabled") }, { status: 400 });
  const db = getDb();
  const codes = generateBackupCodes(BACKUP_CODE_COUNT);
  await db.delete(adminBackupCodes).where(and(eq(adminBackupCodes.adminId, admin.id), isNull(adminBackupCodes.usedAt)));
  await db.insert(adminBackupCodes).values(codes.map((c) => ({ adminId: admin.id, codeHash: hashBackupCode(c) })));
  await logActivity(admin.id, "totp_backup_codes_regenerated");
  return NextResponse.json({ ok: true, backupCodes: codes });
}
