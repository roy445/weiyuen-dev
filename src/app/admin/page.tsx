import Link from "next/link";
import { getDb } from "@/lib/db";
import { projects, contactMessages, analyticsEvents, adminActivityLogs } from "@/lib/db/schema";
import { eq, desc, gte, sql, count } from "drizzle-orm";
import { LayoutDashboard, Inbox } from "lucide-react";
import { AnimatedNumber } from "@/components/motion";
import { getAdminLocale, adminT, adminActivityLabel } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
function Stat({ label, value }: { label: string; value: number | string }) {
  return (<div className="card transition duration-300 hover:border-accent/40"><p className="text-xs text-muted">{label}</p><p className="mt-1 text-3xl font-bold">{typeof value === "number" ? <AnimatedNumber value={value} /> : value}</p></div>);
}
export default async function AdminDashboard() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let stats = { total: 0, published: 0, drafts: 0, messages: 0, unread: 0, today: 0, week: 0, month: 0 };
  let recentMessages: { id: string; publicId: string; name: string; type: string; createdAt: Date | null }[] = [];
  let topProjects: { slug: string; views: number }[] = [];
  let activity: { action: string; createdAt: Date | null }[] = [];
  try {
    const db = getDb();
    const [p] = await db.select({ total: count(), published: sql<number>`count(*) filter (where ${projects.status} = 'published')`, drafts: sql<number>`count(*) filter (where ${projects.status} = 'draft')` }).from(projects);
    const [m] = await db.select({ total: count(), unread: sql<number>`count(*) filter (where ${contactMessages.status} = 'unread')` }).from(contactMessages);
    const now = new Date();
    const day = new Date(now); day.setHours(0, 0, 0, 0);
    const week = new Date(now.getTime() - 7 * 86400000); const month = new Date(now.getTime() - 30 * 86400000);
    const [a] = await db.select({ today: sql<number>`count(*) filter (where ${analyticsEvents.createdAt} >= ${day.toISOString()})`, week: sql<number>`count(*) filter (where ${analyticsEvents.createdAt} >= ${week.toISOString()})`, month: sql<number>`count(*) filter (where ${analyticsEvents.createdAt} >= ${month.toISOString()})` }).from(analyticsEvents);
    stats = { total: Number(p?.total ?? 0), published: Number(p?.published ?? 0), drafts: Number(p?.drafts ?? 0), messages: Number(m?.total ?? 0), unread: Number(m?.unread ?? 0), today: Number(a?.today ?? 0), week: Number(a?.week ?? 0), month: Number(a?.month ?? 0) };
    recentMessages = await db.select({ id: contactMessages.id, publicId: contactMessages.publicId, name: contactMessages.name, type: contactMessages.type, createdAt: contactMessages.createdAt }).from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(5);
    topProjects = (await db.select({ slug: projects.slug, views: count(analyticsEvents.id) }).from(analyticsEvents).leftJoin(projects, eq(analyticsEvents.projectId, projects.id)).groupBy(projects.slug).orderBy(desc(count(analyticsEvents.id))).limit(5)).map((r) => ({ slug: r.slug ?? "(home)", views: Number(r.views) }));
    activity = await db.select({ action: adminActivityLogs.action, createdAt: adminActivityLogs.createdAt }).from(adminActivityLogs).orderBy(desc(adminActivityLogs.createdAt)).limit(10);
  } catch { /* empty state below — no fake data */ }
  return (
    <div>
      <div className="card flex items-center gap-4 bg-sunny-soft">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-accent text-onAccent" aria-hidden><LayoutDashboard size={28} /></span>
        <div>
          <h1 className="text-2xl font-bold">{t("nav.dashboard")}</h1>
          <p className="mt-1 text-sm text-muted">{t("dash.intro")}</p>
        </div>
      </div>
      <section className="card mt-6" aria-label={t("dash.quickTitle")}>
        <h2 className="font-semibold">{t("dash.quickTitle")}</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <Link href="/admin/projects" className="btn-primary">{t("dash.newProject")}</Link>
          <Link href="/admin/messages?status=unread" className="btn-secondary">{t("dash.viewUnread")}</Link>
          <Link href="/admin/orders" className="btn-secondary">{t("dash.viewOrders")}</Link>
        </div>
      </section>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t("dash.todayVisitors")} value={stats.today} /><Stat label={t("dash.weekVisitors")} value={stats.week} /><Stat label={t("dash.monthVisitors")} value={stats.month} /><Stat label={t("dash.totalProjects")} value={stats.total} />
        <Stat label={t("dash.published")} value={stats.published} /><Stat label={t("dash.drafts")} value={stats.drafts} /><Stat label={t("dash.messagesTotal")} value={stats.messages} /><Stat label={t("dash.unread")} value={stats.unread} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card"><h2 className="font-semibold">{t("dash.recentRequests")}</h2>
          {recentMessages.length === 0 ? <div className="mt-3 flex items-center gap-3 text-sm text-muted"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent" aria-hidden><Inbox size={20} /></span><p>{t("dash.noMessages")}</p></div> : <ul className="mt-3 space-y-2 text-sm">{recentMessages.map((m) => (<li key={m.id}><Link href="/admin/messages" className="hover:underline"><span className="font-medium">{m.name}</span> · {m.type} · {m.publicId}</Link></li>))}</ul>}
          <Link href="/admin/messages" className="mt-4 inline-block text-sm text-accent hover:underline">{t("dash.viewInbox")}</Link>
        </section>
        <section className="card"><h2 className="font-semibold">{t("dash.topProjects")}</h2>
          {topProjects.length === 0 ? <p className="mt-3 text-sm text-muted">{t("dash.noViews")}</p> : <ol className="mt-3 space-y-2 text-sm">{topProjects.map((x, i) => (<li key={x.slug}>{i + 1}. {x.slug} — {t("dash.views").replace("{COUNT}", String(x.views))}</li>))}</ol>}
        </section>
      </div>
      <section className="card mt-6"><h2 className="font-semibold">{t("dash.recentActivity")}</h2>
        {activity.length === 0 ? <p className="mt-3 text-sm text-muted">{t("common.noActivity")}</p> : <ul className="mt-3 space-y-1 text-sm text-muted">{activity.map((a, i) => (<li key={i}>{adminActivityLabel(locale, a.action)} — {a.createdAt ? new Date(a.createdAt).toLocaleString(locale) : ""}</li>))}</ul>}
      </section>
    </div>
  );
}
