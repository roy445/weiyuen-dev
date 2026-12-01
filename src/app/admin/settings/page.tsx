import { getDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { SettingsField, BilingualSettingsField, SiteStatusControl, ThemeControl, ThemeScheduleControl, PromoControl } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
async function getMap(keys: string[]) {
  const out: Record<string, { value: string; valueZh: string; valueEn: string }> = {};
  try {
    const rows = await getDb().select().from(siteSettings);
    for (const k of keys) { const r = rows.find((x) => x.key === k); out[k] = { value: r?.value ?? "", valueZh: r?.valueZh ?? "", valueEn: r?.valueEn ?? "" }; }
  } catch { for (const k of keys) out[k] = { value: "", valueZh: "", valueEn: "" }; }
  return out;
}
export default async function AdminSettings() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const s = await getMap(["site_name", "tagline", "contact_email", "github_url", "announcement", "footer_text", "privacy_policy", "order_link_expiry_days", "order_email_from"]);
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.settings")}</h1>
      <p className="mt-1 text-sm text-muted">{t("settings.note")}</p>
      <div className="mt-6 space-y-4">
        <SiteStatusControl locale={locale} />
        <ThemeControl locale={locale} />
        <ThemeScheduleControl locale={locale} />
        <PromoControl locale={locale} />
        <SettingsField settingKey="order_link_expiry_days" label={t("settings.orderExpiry")} hint={t("settings.hint.orderExpiry")} initial={s.order_link_expiry_days.value || "7"} locale={locale} />
        <SettingsField settingKey="order_email_from" label={t("settings.orderEmailFrom")} hint={t("settings.hint.orderEmailFrom")} initial={s.order_email_from.value} locale={locale} />
        <SettingsField settingKey="site_name" label={t("settings.siteName")} initial={s.site_name.value || "WEIYUEN.DEV"} locale={locale} />
        <SettingsField settingKey="tagline" label={t("settings.tagline")} initial={s.tagline.value || "Building Ideas Into Real Products."} locale={locale} />
        <SettingsField settingKey="contact_email" label={t("settings.contactEmail")} initial={s.contact_email.value} locale={locale} />
        <SettingsField settingKey="github_url" label={t("settings.githubUrl")} initial={s.github_url.value} locale={locale} />
        <SettingsField settingKey="announcement" label={t("settings.announcement")} initial={s.announcement.value} locale={locale} />
        <SettingsField settingKey="footer_text" label={t("settings.footerText")} initial={s.footer_text.value} locale={locale} />
        <BilingualSettingsField settingKey="privacy_policy" zhLabel={t("settings.privacyPolicyZh")} enLabel={t("settings.privacyPolicyEn")} initialZh={s.privacy_policy.valueZh || s.privacy_policy.value} initialEn={s.privacy_policy.valueEn} multiline locale={locale} />
      </div>
    </div>
  );
}
