import { getDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { SettingsField } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
async function getMap(keys: string[]) {
  const out: Record<string, string> = {};
  try { const rows = await getDb().select().from(siteSettings); for (const k of keys) { const r = rows.find((x) => x.key === k); out[k] = r?.value ?? ""; } } catch { for (const k of keys) out[k] = ""; }
  return out;
}
export default async function AdminSeo() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const s = await getMap(["seo_title", "seo_description", "og_image"]);
  return (
    <div>
      <h1 className="text-2xl font-bold">SEO</h1>
      <p className="mt-1 text-sm text-muted">{t("seo.note")}</p>
      <div className="mt-6 space-y-4">
        <SettingsField settingKey="seo_title" label={t("seo.title")} initial={s.seo_title || "WEIYUEN.DEV — Student Independent Developer"} locale={locale} />
        <SettingsField settingKey="seo_description" label={t("seo.description")} initial={s.seo_description} multiline locale={locale} />
        <SettingsField settingKey="og_image" label={t("seo.ogImage")} initial={s.og_image} locale={locale} />
      </div>
      <div className="card mt-6 text-sm"><a href="/sitemap.xml" target="_blank" className="text-accent underline">{t("seo.viewSitemap")}</a> · <a href="/robots.txt" target="_blank" className="ml-3 text-accent underline">{t("seo.viewRobots")}</a></div>
    </div>
  );
}
