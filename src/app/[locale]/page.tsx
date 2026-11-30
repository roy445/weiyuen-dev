import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getVisibleProjects, getSkills, getServices, getAbout, getEffectiveTheme } from "@/lib/public-data";
import ProjectCard from "@/components/ProjectCard";
import Mascot from "@/components/Mascot";
import ReferralSection from "@/components/ReferralSection";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import { Reveal, Squish, Stagger, StaggerItem } from "@/components/motion";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function HomePage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [projects, skills, services, about, themeInfo] = await Promise.all([
    getVisibleProjects(locale), getSkills(locale), getServices(locale), getAbout(locale), getEffectiveTheme(),
  ]);
  const { theme } = themeInfo;
  const featured = projects.filter((p) => p.featured);
  const heroText = about.hero_text || t(locale, "heroIntro");
  return (
    <div>
      <section className="relative mx-auto max-w-site px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        {/* Floating doodles for a livelier hero (decorative only). */}
        <span aria-hidden="true" className="float-slow pointer-events-none absolute left-[6%] top-10 hidden text-2xl text-butter sm:block">✦</span>
        <span aria-hidden="true" className="float-slow-late pointer-events-none absolute right-[8%] top-24 hidden text-xl text-tang sm:block">✧</span>
        <span aria-hidden="true" className="float-slow pointer-events-none absolute bottom-8 left-[42%] hidden text-lg text-mint sm:block">✦</span>
        <Stagger>
          <div className="flex flex-col-reverse items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <StaggerItem><p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">WEIYUEN.DEV</p></StaggerItem>
              <StaggerItem><h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                {locale === "zh-TW" ? "Student Independent Developer" : "Student Independent Developer"}
              </h1></StaggerItem>
              <StaggerItem><p className="mt-3 text-xl font-medium text-ink sm:text-2xl"><span className="squiggle">{t(locale, "tagline")}</span></p></StaggerItem>
              <StaggerItem><p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{heroText}</p></StaggerItem>
              <StaggerItem><Squish className="mt-8 flex flex-wrap gap-3">
                <Link href={`/${locale}/projects`} className="btn-primary">{t(locale, "explore")} <ArrowRight size={16} /></Link>
                <Link href={`/${locale}/contact`} className="btn-secondary"><Mail size={16} /> {t(locale, "contactMe")}</Link>
              </Squish></StaggerItem>
              {about.availability ? <StaggerItem><p className="mt-6 inline-block rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">{about.availability}</p></StaggerItem> : null}
            </div>
            <StaggerItem className="shrink-0 self-center text-center">
              <div className="pop-in">
                <div className="frame-doodle mascot-float bg-sunny-soft p-2">
                  <Mascot variant="wave" season={theme} size={148} locale={locale} />
                </div>
              </div>
              <p className="mt-3 text-sm font-bold">{locale === "zh-TW" ? `嗨，我是${MASCOT_NAME}！` : `Hi, I'm ${MASCOT_NAME_EN}!`}</p>
              <p className="text-xs text-muted">{locale === "zh-TW" ? "一顆愛寫程式的小橘子" : "A little orange who loves to code"}</p>
            </StaggerItem>
          </div>
        </Stagger>
      </section>

      <Reveal>
        <section className="mx-auto max-w-site px-4 pb-16 sm:px-6">
          <div className="flex items-end justify-between"><h2 className="text-2xl font-bold"><span className="squiggle">{t(locale, "featured")}</span></h2><Link href={`/${locale}/projects`} className="text-sm text-accent hover:underline">{locale === "zh-TW" ? "查看全部 →" : "View all →"}</Link></div>
          {featured.length === 0 && projects.length === 0 ? (
            <div className="card mt-6 flex flex-col items-center gap-2 py-10 text-center text-sm text-muted">
              <Mascot variant="happy" season={theme} size={96} locale={locale} />
              <p>{t(locale, "noProjects")}</p>
              <p className="text-xs">{locale === "zh-TW" ? `${MASCOT_NAME}正在等第一個作品上架！` : `${MASCOT_NAME_EN} is waiting for the first project!`}</p>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {(featured.length ? featured : projects).slice(0, 6).map((p, i) => (<Reveal key={p.id} delay={Math.min(i, 5) * 0.06}><ProjectCard p={p} locale={locale} /></Reveal>))}
            </div>
          )}
        </section>
      </Reveal>

      <Reveal>
        <section className="border-y border-line bg-surface">
          <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
            <h2 className="text-2xl font-bold">{t(locale, "skills")}</h2>
            {skills.length === 0 ? <p className="mt-4 text-sm text-muted">{t(locale, "noSkills")}</p> : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{skills.slice(0, 9).map((s, i) => (<Reveal key={s.id} delay={Math.min(i, 5) * 0.05}><div className="card lift hover:border-accent/40"><p className="font-semibold">{s.name}</p><p className="mt-1 text-xs text-accent">{s.category}</p>{s.description ? <p className="mt-2 text-sm text-muted">{s.description}</p> : null}</div></Reveal>))}</div>
            )}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto max-w-site px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold">{t(locale, "services")}</h2>
          {services.length === 0 ? <p className="mt-4 text-sm text-muted">{t(locale, "noServices")}</p> : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{services.slice(0, 6).map((s, i) => (<Reveal key={s.id} delay={Math.min(i, 5) * 0.05}><div className="card lift hover:border-accent/40"><h3 className="font-semibold">{s.title}</h3>{s.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p> : null}<Link href={`/${locale}/contact`} className="mt-3 inline-block text-sm font-medium text-accent hover:underline">{t(locale, "contactMe")} →</Link></div></Reveal>))}</div>
          )}
          <div className="card lift mt-12 bg-sunny-soft">
            <h2 className="text-xl font-bold">{t(locale, "contactTitle")}</h2>
            <p className="mt-2 text-sm text-ink/70">{t(locale, "contactIntro")}</p>
            <Link href={`/${locale}/contact`} className="btn-primary mt-5">{t(locale, "contactMe")} <ArrowRight size={16} /></Link>
          </div>
        </section>
      </Reveal>

      {/* Collaboration referral: introduce Wei with verified facts only and
          invite visitors to recommend him. */}
      <Reveal>
        <div className="mx-auto max-w-site px-4 pb-16 sm:px-6">
          <ReferralSection locale={locale} season={theme} />
        </div>
      </Reveal>
    </div>
  );
}
