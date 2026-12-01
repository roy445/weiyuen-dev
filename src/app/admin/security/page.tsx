import { getDb } from "@/lib/db";
import { admins, adminSessions, adminActivityLogs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentAdmin } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT, adminActivityLabel } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminSecurity() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const admin = await getCurrentAdmin();
  let sessions: { id: string; createdAt: Date | null; expiresAt: Date; userAgent: string | null }[] = [];
  let activity: { action: string; createdAt: Date | null }[] = [];
  try {
    const db = getDb();
    if (admin) sessions = await db.select({ id: adminSessions.id, createdAt: adminSessions.createdAt, expiresAt: adminSessions.expiresAt, userAgent: adminSessions.userAgent }).from(adminSessions).where(eq(adminSessions.adminId, admin.id)).orderBy(desc(adminSessions.createdAt)).limit(10);
    activity = await db.select({ action: adminActivityLogs.action, createdAt: adminActivityLogs.createdAt }).from(adminActivityLogs).orderBy(desc(adminActivityLogs.createdAt)).limit(20);
    void admins;
  } catch { /* empty */ }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.security")}</h1>
      <p className="mt-1 text-sm text-muted">{t("security.note")}</p>
      <div className="mt-6"><ChangePasswordForm locale={locale} /></div>
      <section className="card mt-6"><h2 className="font-semibold">{t("security.sessions")}</h2>{sessions.length === 0 ? <p className="mt-3 text-sm text-muted">{t("security.noSessions")}</p> : <ul className="mt-3 space-y-2 text-sm text-muted">{sessions.map((s) => (<li key={s.id}>{s.createdAt ? new Date(s.createdAt).toLocaleString(locale) : ""} — {t("security.expires")} {new Date(s.expiresAt).toLocaleString(locale)} — {s.userAgent ?? ""}</li>))}</ul>}</section>
      <section className="card mt-6"><h2 className="font-semibold">{t("security.activity")}</h2>{activity.length === 0 ? <p className="mt-3 text-sm text-muted">{t("common.noActivity")}</p> : <ul className="mt-3 space-y-1 text-sm text-muted">{activity.map((a, i) => (<li key={i}>{adminActivityLabel(locale, a.action)} — {a.createdAt ? new Date(a.createdAt).toLocaleString(locale) : ""}</li>))}</ul>}</section>
    </div>
  );
}
