import { getDb } from "@/lib/db";
import { analyticsEvents, projects } from "@/lib/db/schema";
import { eq, desc, count } from "drizzle-orm";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminAnalytics() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let byPath: { path: string; views: number }[] = [];
  let byDevice: { device: string | null; views: number }[] = [];
  let total = 0;
  try {
    const db = getDb();
    byPath = (await db.select({ path: analyticsEvents.path, views: count() }).from(analyticsEvents).groupBy(analyticsEvents.path).orderBy(desc(count())).limit(20)).map((r) => ({ path: r.path, views: Number(r.views) }));
    byDevice = (await db.select({ device: analyticsEvents.deviceType, views: count() }).from(analyticsEvents).groupBy(analyticsEvents.deviceType)).map((r) => ({ device: r.device, views: Number(r.views) }));
    total = byPath.reduce((a, b) => a + b.views, 0);
    void projects; void eq;
  } catch { /* empty */ }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.analytics")}</h1>
      <p className="mt-1 text-sm text-muted">{t("analytics.note")}</p>
      <div className="card mt-6"><p className="text-xs text-muted">{t("analytics.total")}</p><p className="mt-1 text-3xl font-bold">{total}</p></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card"><h2 className="font-semibold">{t("analytics.topPages")}</h2>{byPath.length === 0 ? <p className="mt-3 text-sm text-muted">{t("analytics.noViews")}</p> : <ol className="mt-3 space-y-3 text-sm">{byPath.map((x) => { const max = byPath[0]?.views ?? 1; return (<li key={x.path}><div className="flex justify-between gap-2"><span className="truncate">{x.path}</span><span className="shrink-0 font-medium">{x.views}</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#FFF1D6]"><div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${Math.max(4, (x.views / max) * 100)}%` }} /></div></li>); })}</ol>}</section>
        <section className="card"><h2 className="font-semibold">{t("analytics.devices")}</h2>{byDevice.length === 0 ? <p className="mt-3 text-sm text-muted">{t("analytics.noViews")}</p> : <ul className="mt-3 space-y-2 text-sm">{byDevice.map((x) => (<li key={x.device ?? "unknown"} className="flex justify-between"><span>{x.device ?? t("analytics.unknown")}</span><span>{x.views}</span></li>))}</ul>}</section>
      </div>
    </div>
  );
}
