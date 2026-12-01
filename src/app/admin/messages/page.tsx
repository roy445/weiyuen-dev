import Link from "next/link";
import { getDb } from "@/lib/db";
import { contactMessages } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { MessageStatus, DeleteButton } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminMessages({ searchParams }: { searchParams: { q?: string; type?: string; status?: string } }) {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let rows: typeof contactMessages.$inferSelect[] = [];
  try { rows = await getDb().select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(200); } catch { /* empty */ }
  const q = (searchParams.q ?? "").toLowerCase();
  const filtered = rows.filter((m) => (!q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)) && (!searchParams.type || m.type === searchParams.type) && (!searchParams.status || m.status === searchParams.status));
  const typeLabel: Record<string, string> = { website: t("messages.type.website"), ai: t("messages.type.ai"), uiux: t("messages.type.uiux"), bugfix: t("messages.type.bugfix"), feature: t("messages.type.feature"), collaboration: t("messages.type.collaboration"), other: t("messages.type.other") };
  const statusLabel: Record<string, string> = { unread: t("messages.status.unread"), read: t("messages.status.read"), in_progress: t("messages.status.in_progress"), done: t("messages.status.done"), archived: t("messages.status.archived"), spam: t("messages.status.spam") };
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.messages")}</h1>
      <form method="get" className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder={t("messages.searchPlaceholder")} className="sm:max-w-xs" />
        <select name="type" defaultValue={searchParams.type ?? ""} className="sm:max-w-xs"><option value="">{t("messages.allTypes")}</option>{["website", "ai", "uiux", "bugfix", "feature", "collaboration", "other"].map((x) => (<option key={x} value={x}>{typeLabel[x] ?? x}</option>))}</select>
        <select name="status" defaultValue={searchParams.status ?? ""} className="sm:max-w-xs"><option value="">{t("messages.allStatuses")}</option>{["unread", "read", "in_progress", "done", "archived", "spam"].map((x) => (<option key={x} value={x}>{statusLabel[x] ?? x}</option>))}</select>
        <button className="btn-primary sm:w-auto">{t("messages.filter")}</button>
      </form>
      {filtered.length === 0 ? <div className="card mt-6 text-center text-sm text-muted">{t("messages.empty")}</div> : (
        <div className="mt-6 space-y-4">{filtered.map((m) => (
          <article key={m.id} className="card">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{m.name} <span className="font-normal text-muted">· {m.email}</span></p><MessageStatus id={m.id} status={m.status} locale={locale} /></div>
            <p className="mt-1 text-xs text-muted">{m.publicId} · {typeLabel[m.type] ?? m.type} · {m.createdAt ? new Date(m.createdAt).toLocaleString(locale) : ""}{m.projectName ? ` · ${m.projectName}` : ""}{m.budget ? ` · ${t("messages.budget")} ${m.budget}` : ""}{m.timeline ? ` · ${t("messages.timeline")} ${m.timeline}` : ""}</p>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{m.details}</p>
            <div className="mt-3 flex gap-3 text-xs"><DeleteButton url={`/api/admin/messages?id=${m.id}`} label={t("messages.delete")} locale={locale} /><Link href={`/admin/orders?from=${m.id}`} className="font-medium text-accent underline">{t("orders.fromMessage")}</Link></div>
          </article>
        ))}</div>
      )}
    </div>
  );
}
