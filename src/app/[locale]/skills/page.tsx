import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getSkills, getEffectiveTheme } from "@/lib/public-data";
import SkillBlock from "@/components/SkillBlock";
export const dynamic = "force-dynamic";
export default async function SkillsPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [skills, themeInfo] = await Promise.all([getSkills(locale), getEffectiveTheme()]);
  const { theme } = themeInfo;
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t(locale, "skills")}</p>
      <h1 className="font-display mt-3 text-4xl font-bold sm:text-5xl">{t(locale, "skills")}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{t(locale, "skillsIntro")}</p>
      <div className="mt-8"><SkillBlock skills={skills} locale={locale} noSkillsText={t(locale, "noSkills")} season={theme} /></div>
    </div>
  );
}
