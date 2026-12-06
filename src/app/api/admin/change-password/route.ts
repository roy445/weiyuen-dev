import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { admins } from "@/lib/db/schema";
import { requireAdmin, hashPassword, verifyPassword, logActivity } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const schema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(12).max(200) });
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin; try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: t("security.unauthorized") }, { status: 401 }); }
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: t("security.passwordTooShort") }, { status: 400 });
  if (!(await verifyPassword(admin.passwordHash, parsed.data.currentPassword))) return NextResponse.json({ error: t("security.currentPasswordWrong") }, { status: 401 });
  await getDb().update(admins).set({ passwordHash: await hashPassword(parsed.data.newPassword) }).where(eq(admins.id, admin.id));
  await logActivity(admin.id, "password_change");
  return NextResponse.json({ ok: true });
}
