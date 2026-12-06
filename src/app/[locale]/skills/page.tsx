import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getSkills } from "@/lib/public-data";
import SkillBlock from "@/components/SkillBlock";
import PageHead from "@/components/PageHead";
import { Reveal, SkillCloud, DecodeText } from "@/components/motion";
export const dynamic = "force-dynamic";
export default async function SkillsPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const skills = await getSkills(locale);
  return (
    <div>
      <PageHead kicker="Skills" title={t(locale, "skills")} watermark="Skills" intro={t(locale, "skillsIntro")} />
      <div className="mx-auto max-w-site px-4 pb-16 pt-10 sm:px-6">
        {skills.length > 0 ? (
          <Reveal>
            <SkillCloud
              items={skills.map((s) => ({ name: s.name, icon: s.icon }))}
              pauseLabel={t(locale, "cloudPause")}
              resumeLabel={t(locale, "cloudResume")}
            />
          </Reveal>
        ) : null}
        <div className="relative mt-10">
          <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">All Skills</span>
          <Reveal className="relative">
            <DecodeText as="h2" text={locale === "zh-TW" ? "全部技術" : "All Skills"} className="font-display text-3xl font-extrabold sm:text-4xl" />
          </Reveal>
          <div className="mt-6"><SkillBlock skills={skills} locale={locale} noSkillsText={t(locale, "noSkills")} /></div>
        </div>
      </div>
    </div>
  );
}
