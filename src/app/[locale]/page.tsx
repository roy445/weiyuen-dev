import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getVisibleProjects, getSkills, getServices, getAbout, getEffectiveTheme } from "@/lib/public-data";
import { CATEGORY_LABEL } from "@/lib/utils";
import ProjectCard from "@/components/ProjectCard";
import Mascot from "@/components/Mascot";
import ReferralSection from "@/components/ReferralSection";
import SkillBlock from "@/components/SkillBlock";
import ServiceBlock from "@/components/ServiceBlock";
import EmptyNote from "@/components/EmptyNote";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import { Reveal, Squish, Stagger, StaggerItem } from "@/components/motion";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

function SectionHead({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h2>
      {action}
    </div>
  );
}

export default async function HomePage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [projects, skills, services, about, themeInfo] = await Promise.all([
    getVisibleProjects(locale), getSkills(locale), getServices(locale), getAbout(locale), getEffectiveTheme(),
  ]);
  const { theme } = themeInfo;
  const featured = projects.filter((p) => p.featured);
  const heroText = about.hero_text || t(locale, "heroIntro");
  const mascotName = locale === "zh-TW" ? MASCOT_NAME : MASCOT_NAME_EN;
  const latest = projects.filter((p) => p.showOnHome).slice(0, 6);
  return (
    <div>
      {/* Hero (DEMO preview style): polka-dot grid + drifting glow blobs,
          role-line kicker, WEIYUEN.DEV as the H1, font-display tagline,
          sparkle pill + availability pill, full-width 阿狐 figure with a
          rotated caption chip. No doodle frame, no floating ✦ spans. */}
      <section className="relative mx-auto max-w-site overflow-hidden px-4 pb-5 pt-4 sm:px-6 sm:pt-10">
        <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full" />
        <div aria-hidden="true" className="hero-glow-amber pointer-events-none absolute -right-16 top-16 h-72 w-72 rounded-full" />
        <Stagger className="relative grid items-center gap-6 sm:gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          <div>
            <StaggerItem><p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t(locale, "roleLine")}</p></StaggerItem>
            <StaggerItem><h1 className="font-display mt-3 text-5xl font-bold leading-[1.02] sm:text-7xl">WEIYUEN.DEV</h1></StaggerItem>
            <StaggerItem><p className="font-display mt-4 max-w-2xl text-2xl font-medium leading-snug sm:text-3xl">{t(locale, "tagline")}</p></StaggerItem>
            <StaggerItem><p className="mt-3 max-w-2xl leading-relaxed text-muted">{heroText}</p></StaggerItem>
            <StaggerItem>
              <p className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-sm font-medium text-accent">
                <Sparkles size={15} className="bob shrink-0" aria-hidden="true" />
                <span className="min-w-0">{t(locale, "heroSparkle")}</span>
              </p>
            </StaggerItem>
            {about.availability ? (
              <StaggerItem>
                <p className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm">
                  <span className="pulse-dot-ok h-2 w-2 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                  <span className="min-w-0">{t(locale, "availabilityLabel")}{locale === "zh-TW" ? "：" : ": "}{about.availability}</span>
                </p>
              </StaggerItem>
            ) : null}
            <StaggerItem><Squish className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/projects`} className="btn-primary">{t(locale, "explore")} <ArrowRight size={16} /></Link>
              <Link href={`/${locale}/contact`} className="btn-secondary">{t(locale, "contactMe")}</Link>
            </Squish></StaggerItem>
          </div>
          <StaggerItem className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <figure className="pop-in relative">
              <span className="mx-auto block w-fit">
                <Mascot variant="wave" season={theme} size={320} locale={locale} />
              </span>
              <figcaption className="absolute -bottom-3 left-6 -rotate-3 rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white shadow-[0_10px_20px_-8px_rgb(180_110_20/0.6)]">
                {mascotName} · {t(locale, "mascotKicker")}
              </figcaption>
            </figure>
          </StaggerItem>
        </Stagger>
      </section>

      <div className="mx-auto max-w-site px-4 sm:px-6">
        {/* Meet 阿狐 */}
        <Reveal className="mt-12 sm:mt-16">
          <section aria-label={mascotName}>
            <SectionHead title={t(locale, "mascotMeet")} />
            <p className="-mt-3 mb-6 max-w-2xl leading-relaxed text-muted">{t(locale, "mascotIntro")}</p>
            <div className="grid gap-6 sm:grid-cols-2">
              <figure className="rounded-2xl border border-line bg-card p-4">
                <span className="mx-auto block w-fit"><Mascot variant="coding" season={theme} size={300} locale={locale} /></span>
                <figcaption className="mt-3 text-center text-sm font-semibold text-accent">{mascotName} · {t(locale, "mascotCodingCaption")}</figcaption>
              </figure>
              <figure className="rounded-2xl border border-line bg-card p-4">
                <span className="mx-auto block w-fit"><Mascot variant="sleeping" season={theme} size={300} locale={locale} /></span>
                <figcaption className="mt-3 text-center text-sm font-semibold text-accent">{mascotName} · {t(locale, "mascotSleepCaption")}</figcaption>
              </figure>
            </div>
          </section>
        </Reveal>

        {/* Featured projects */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "featured")}
              action={<Link href={`/${locale}/projects`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            {featured.length === 0 && projects.length === 0 ? (
              <EmptyNote locale={locale} season={theme}>{t(locale, "noProjects")}</EmptyNote>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(featured.length ? featured : projects).slice(0, 6).map((p) => (<ProjectCard key={p.slug} p={p} locale={locale} />))}
              </div>
            )}
          </section>
        </Reveal>

        {/* Latest (projects flagged showOnHome in admin — same as the DEMO
            preview; hidden when there is nothing flagged). */}
        {latest.length > 0 ? (
          <Reveal className="mt-12 sm:mt-16">
            <section>
              <SectionHead title={t(locale, "latest")} />
              <div className="divide-y divide-line rounded-xl border border-line bg-card">
                {latest.map((p) => {
                  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
                  return (
                    <Link key={p.slug} href={`/${locale}/projects/${p.slug}`} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface">
                      <span>
                        <span className="font-medium">{p.title}</span>
                        <span className="block text-sm text-muted">{cat ? (locale === "zh-TW" ? cat.zh : cat.en) : ""}</span>
                      </span>
                      <ArrowUpRight size={18} className="shrink-0 text-muted" />
                    </Link>
                  );
                })}
              </div>
            </section>
          </Reveal>
        ) : null}

        {/* Skills */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "skills")}
              action={<Link href={`/${locale}/skills`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            <SkillBlock skills={skills.slice(0, 6)} locale={locale} noSkillsText={t(locale, "noSkills")} season={theme} />
          </section>
        </Reveal>

        {/* Services */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "services")}
              action={<Link href={`/${locale}/services`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            <ServiceBlock services={services.slice(0, 4)} locale={locale} noServicesText={t(locale, "noServices")} season={theme} />
          </section>
        </Reveal>

        {/* Collaborate accent band (replaces the old sunny-soft contact card). */}
        <Reveal className="mt-12 sm:mt-16">
          <section className="shine rounded-2xl bg-accent px-6 py-10 text-white sm:px-10">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">{t(locale, "collaborateTitle")}</h2>
            <p className="mt-3 max-w-xl opacity-90">{t(locale, "collaborateBody")}</p>
            <Link href={`/${locale}/contact`} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-6 py-3 font-medium text-accent transition hover:opacity-90 active:scale-[0.97]">
              {t(locale, "contactMe")}
            </Link>
          </section>
        </Reveal>

        {/* Collaboration referral: introduce Wei with verified facts only and
            invite visitors to recommend him. */}
        <Reveal className="mt-12 pb-16 sm:mt-16">
          <ReferralSection locale={locale} season={theme} />
        </Reveal>
      </div>
    </div>
  );
}
