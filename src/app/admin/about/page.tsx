import { getDb } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { SettingsField, BilingualSettingsField } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
// Reads all three columns: value (legacy/single-language), valueZh and
// valueEn. Bilingual fields fall back to `value` for the Chinese box when
// valueZh was never written, so older rows still show their content.
async function getMap(keys: string[]) {
  const out: Record<string, { value: string; valueZh: string; valueEn: string }> = {};
  try {
    const rows = await getDb().select().from(siteSettings);
    for (const k of keys) { const r = rows.find((x) => x.key === k); out[k] = { value: r?.value ?? "", valueZh: r?.valueZh ?? "", valueEn: r?.valueEn ?? "" }; }
  } catch { for (const k of keys) out[k] = { value: "", valueZh: "", valueEn: "" }; }
  return out;
}
export default async function AdminAbout() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const s = await getMap(["display_name", "title", "bio", "philosophy", "vision", "hero_text", "availability"]);
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.about")}</h1>
      <p className="mt-1 text-sm text-muted">{t("about.note")}</p>
      <div className="mt-6 space-y-4">
        <SettingsField settingKey="display_name" label={t("about.displayName")} initial={s.display_name.value} locale={locale} />
        <BilingualSettingsField settingKey="title" zhLabel={t("about.titleZh")} enLabel={t("about.titleEn")} initialZh={s.title.valueZh || s.title.value} initialEn={s.title.valueEn} locale={locale} />
        <BilingualSettingsField settingKey="hero_text" zhLabel={t("about.heroTextZh")} enLabel={t("about.heroTextEn")} initialZh={s.hero_text.valueZh || s.hero_text.value} initialEn={s.hero_text.valueEn} multiline locale={locale} />
        <BilingualSettingsField settingKey="bio" zhLabel={t("about.bioZh")} enLabel={t("about.bioEn")} initialZh={s.bio.valueZh || s.bio.value} initialEn={s.bio.valueEn} multiline locale={locale} />
        <BilingualSettingsField settingKey="philosophy" zhLabel={t("about.philosophyZh")} enLabel={t("about.philosophyEn")} initialZh={s.philosophy.valueZh || s.philosophy.value} initialEn={s.philosophy.valueEn} multiline locale={locale} />
        <BilingualSettingsField settingKey="vision" zhLabel={t("about.visionZh")} enLabel={t("about.visionEn")} initialZh={s.vision.valueZh || s.vision.value} initialEn={s.vision.valueEn} multiline locale={locale} />
        <BilingualSettingsField settingKey="availability" zhLabel={t("about.availabilityZh")} enLabel={t("about.availabilityEn")} initialZh={s.availability.valueZh || s.availability.value} initialEn={s.availability.valueEn} locale={locale} />
      </div>
    </div>
  );
}
