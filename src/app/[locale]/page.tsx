import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles, ChevronDown } from "lucide-react";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getVisibleProjects, getSkills, getServices, getAbout } from "@/lib/public-data";
import { CATEGORY_LABEL } from "@/lib/utils";
import ProjectCard from "@/components/ProjectCard";
import ReferralSection from "@/components/ReferralSection";
import SkillKeyboard from "@/components/SkillKeyboard";
import ServiceBlock from "@/components/ServiceBlock";
import EmptyNote from "@/components/EmptyNote";
import FeaturedDeepDive from "@/components/home/FeaturedDeepDive";
import NowStrip from "@/components/home/NowStrip";
import HowIWork from "@/components/home/HowIWork";
import Timeline from "@/components/home/Timeline";
import ActivityGrid from "@/components/home/ActivityGrid";
import SkillsOverview from "@/components/home/SkillsOverview";
import { Reveal, Stagger, StaggerItem, DecodeText, HeroParallax, StatCounter, SkillMarquee, ShimmerButton } from "@/components/motion";
import { Magnet } from "@/components/anim/react-bits/Magnet";
import { ClickSpark } from "@/components/anim/react-bits/ClickSpark";
import { TapPress } from "@/components/anim/mobile/TapPress";
import { MaskedReveal } from "@/components/anim/reveals/MaskedReveal";
import { DrawLine } from "@/components/anim/gsap/DrawLine";
import { KeyboardCascade } from "@/components/anim/anime/KeyboardCascade";
import { StoryTimeline } from "@/components/anim/gsap/StoryTimeline";
import { ScrollSyncDivider } from "@/components/anim/anime/ScrollSyncDivider";
import { StarBorder } from "@/components/anim/react-bits/StarBorder";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

// Section head (redesign v2, type v3): faint English watermark behind
// the title, decode heading, optional "view all" action. The heading is
// the extra-bold grotesque, white, tight, very large.
function SectionHead({ title, watermark, action }: { title: string; watermark: string; action?: React.ReactNode }) {
  return (
    <div className="relative mb-6">
      <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">{watermark}</span>
      <div className="relative flex items-end justify-between gap-4">
        <DecodeText as="h2" text={title} className="font-display text-3xl font-extrabold sm:text-4xl" />
        {action}
      </div>
    </div>
  );
}

export default async function HomePage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [projects, skills, services, about] = await Promise.all([
    getVisibleProjects(locale), getSkills(locale), getServices(locale), getAbout(locale),
  ]);
  const heroText = about.hero_text || t(locale, "heroIntro");
  // Published projects, oldest first — the deep-dives and the timeline
  // both read this order (StudyNova 2026-12-05, then FLUXKIT 2026-12-06).
  const published = projects
    .filter((p) => p.status === "published")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    .slice(0, 2);
  const latest = projects.filter((p) => p.showOnHome).slice(0, 6);
  // Honest numbers only — counted from the real database, never invented.
  const demosOnline = projects.filter((p) => p.demoStatus === "online").length;
  const latestPublished = published.length > 0 ? published[published.length - 1] : null;
  // Timeline entries exist only for the two verified publish events
  // (slugs live in components/home/Timeline.tsx); hide the whole section
  // if neither project is published.
  const hasTimelineEntries = ["studynova-ai", "fluxkit"].some((slug) => published.some((p) => p.slug === slug));
  // Marquee names: canonical skill names (English name when one exists),
  // deduplicated, blanks dropped — the same real data as the keyboard.
  const marqueeNames = [...new Set(skills.map((s) => s.nameEn ?? s.name).filter((n) => n && n.trim().length > 0))];
  return (
    <div>
      {/* Hero (redesign v2): full-viewport, dark. Giant outlined En.DEV
          watermark drifting on parallax behind the content, polka-dot grid
          + drifting glow blobs, role-line kicker, H1, tagline, hero text,
          status pill (only when every visible demo is online), availability
          pill, CTAs, honest stats, scroll hint. No mascot. */}
      <section className="relative mx-auto flex min-h-[calc(100svh-5rem)] max-w-site flex-col justify-center overflow-hidden px-4 pb-16 pt-10 sm:px-6">
        <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full" />
        <div aria-hidden="true" className="hero-glow-amber pointer-events-none absolute -right-16 top-16 h-72 w-72 rounded-full" />
        <HeroParallax className="pointer-events-none absolute inset-x-0 top-2 sm:top-6" amount={70}>
          <span aria-hidden className="hero-outline block whitespace-nowrap text-center font-display text-[16.5vw] font-black leading-none tracking-tight">En.DEV</span>
        </HeroParallax>
        <Stagger className="relative">
          <div>
            <StaggerItem><p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t(locale, "roleLine")}</p></StaggerItem>
            {/* Hero H1 (redesign v5): decode entrance — random glyphs
                resolve into "En.DEV" left to right, ".DEV" in accent.
                Full text is in the DOM from first paint (SEO + no-JS);
                reduced motion shows the final text immediately. */}
            <DecodeText as="h1" text="En.DEV" accent=".DEV" accentGradient className="font-display mt-3 text-5xl font-black leading-[1.02] tracking-[-0.04em] sm:text-8xl" />
            {/* Hero underline (redesign v8): GSAP DrawSVG draws the amber
                rule under the H1 once on reveal. */}
            <DrawLine variant="underline" className="mt-2 w-64" />
            {/* Hero tagline (redesign v8): masked word-by-word rise
                (MaskedReveal) instead of the plain Stagger fade — the
                tagline is the one hero line with no other entrance on it. */}
            <MaskedReveal as="p" text={t(locale, "tagline")} className="font-hand mt-4 max-w-2xl text-4xl font-bold leading-snug sm:text-5xl" />
            <StaggerItem><p className="mt-3 max-w-2xl leading-relaxed text-muted">{heroText}</p></StaggerItem>
            <StaggerItem>
              <p className="mt-6 inline-flex max-w-full items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-sm font-medium text-accent">
                <Sparkles size={15} className="shrink-0" aria-hidden="true" />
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
            {projects.length > 0 && demosOnline === projects.length ? (
              <StaggerItem>
                <p className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm">
                  <span className="pulse-dot-accent h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  <span className="min-w-0">{t(locale, "allDemosOnline")}</span>
                </p>
              </StaggerItem>
            ) : null}
            <StaggerItem>
              <div className="mt-8 flex flex-wrap gap-3">
                {/* Hero CTAs (redesign v8): react-bits Magnet replaces the
                    old Magnetic (one-for-one upgrade), ClickSpark adds a
                    click burst inside it — hover pull and click burst are
                    different triggers, not competing effects.
                    Redesign v9, Part 1: TapPress outside Magnet — on a
                    phone Magnet does nothing (mouse-only), so the press
                    scale + light haptic is the tap feedback. On desktop
                    TapPress is a bare fragment, so the CTAs are exactly v8. */}
                <TapPress><Magnet><ClickSpark><ShimmerButton href={`/${locale}/projects`}>{t(locale, "explore")} <ArrowRight size={16} /></ShimmerButton></ClickSpark></Magnet></TapPress>
                <TapPress><Magnet><ClickSpark><Link href={`/${locale}/contact`} className="btn-secondary">{t(locale, "contactMe")}</Link></ClickSpark></Magnet></TapPress>
              </div>
            </StaggerItem>
            <StaggerItem>
              <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted">{t(locale, "statProjects")}</dt>
                  <dd className="mt-1 font-display text-4xl font-extrabold"><StatCounter value={projects.length} /></dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted">{t(locale, "statSkills")}</dt>
                  <dd className="mt-1 font-display text-4xl font-extrabold"><StatCounter value={skills.length} /></dd>
                </div>
                <div>
                  <dt className="text-xs uppercase tracking-wider text-muted">{t(locale, "statDemosOnline")}</dt>
                  <dd className="mt-1 font-display text-4xl font-extrabold"><StatCounter value={demosOnline} /></dd>
                </div>
              </dl>
            </StaggerItem>
          </div>
        </Stagger>
        <p className="relative mt-12 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted">
          <ChevronDown size={14} className="animate-bounce" aria-hidden="true" />{t(locale, "scrollHint")}
        </p>
        {/* 3D skill keyboard (redesign v4): every keycap is one of Wei's
            real skills — hover or tap a key to read it. Scroll tilts the
            board (read-only); the readout stays flat. */}
        <div className="relative mt-14">
          {/* Keyboard entrance (redesign v8): anime.js grid stagger —
              keys ripple in from the center on first view. Press/ripple
              is the interaction; this cascade is the entrance. */}
          <KeyboardCascade>
            <SkillKeyboard skills={skills} locale={locale} />
          </KeyboardCascade>
        </div>
      </section>

      {/* Tech-word marquee (redesign v5): a slow strip of Wei's real
          skill names, full-bleed between the hero and the projects.
          Pauses on hover; hidden under reduced motion. */}
      <SkillMarquee names={marqueeNames} />

      {/* "Currently" strip (redesign v6): live status, all counts computed
          from the database — never hardcoded. */}
      <NowStrip
        locale={locale}
        publishedCount={published.length}
        demosOnline={demosOnline}
        skillsCount={skills.length}
        latestTitle={latestPublished?.title ?? null}
        availability={about.availability ?? ""}
      />

      <div className="mx-auto max-w-site px-4 sm:px-6">
        {/* Featured projects — deep-dives for the published projects
            (redesign v6). Falls back to the card grid when nothing is
            published yet, and to the empty state when there is nothing
            visible at all. */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "featured")}
              watermark="Featured"
              action={<Link href={`/${locale}/projects`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            {published.length > 0 ? (
              <FeaturedDeepDive projects={published} locale={locale} />
            ) : projects.length === 0 ? (
              <EmptyNote locale={locale}>{t(locale, "noProjects")}</EmptyNote>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.slice(0, 6).map((p) => (<ProjectCard key={p.slug} p={p} locale={locale} />))}
              </div>
            )}
          </section>
        </Reveal>

        {/* Skills overview (redesign v6): every public skill grouped by
            its real category, as chips with honest counts. The keyboard
            in the hero is where each skill is explained — see the note
            in the component. */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "skills")}
              watermark="Skills"
              action={<Link href={`/${locale}/skills`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            {skills.length === 0 ? (
              <EmptyNote locale={locale}>{t(locale, "noSkills")}</EmptyNote>
            ) : (
              <SkillsOverview skills={skills} locale={locale} />
            )}
          </section>
        </Reveal>
      </div>

      {/* How I work (redesign v6): full-bleed band — the real process,
          grounded in the approved order terms (rendered verbatim). */}
      <Reveal className="mt-12 sm:mt-16">
        <HowIWork locale={locale} />
      </Reveal>

      <div className="mx-auto max-w-site px-4 sm:px-6">
        {/* Timeline (redesign v6): only the two verifiable publish dates,
            listed at left with the honest December 2026 activity grid at
            right (redesign v6 second-batch reference #1 — the same two
            dates, no invented activity). */}
        {hasTimelineEntries ? (
          <Reveal className="mt-12 sm:mt-16">
            {/* Timeline divider (redesign v8): anime.js scroll-synced draw
                replaces the static top border — the line draws as you scroll. */}
            <ScrollSyncDivider className="w-full" />
            <section className="pt-12 sm:pt-16">
              <SectionHead title={t(locale, "timelineTitle")} watermark="Timeline" />
              {/* Timeline scrub (redesign v8): one GSAP scrubbed timeline
                  grows the amber spine while entries + activity days arrive
                  in sequence — unpinned, translate-only. */}
              <StoryTimeline>
                <div className="grid gap-10 lg:grid-cols-[1fr_320px] lg:gap-12">
                  <Timeline projects={published} locale={locale} />
                  <ActivityGrid projects={published} locale={locale} />
                </div>
              </StoryTimeline>
            </section>
          </Reveal>
        ) : null}

        {/* Latest (projects flagged showOnHome in admin — hidden when there
            is nothing flagged). */}
        {latest.length > 0 ? (
          <Reveal className="mt-12 sm:mt-16">
            <section>
              <SectionHead title={t(locale, "latest")} watermark="Latest" />
              <div className="divide-y divide-line rounded-2xl border border-line bg-card">
                {latest.map((p) => {
                  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
                  return (
                    <Link key={p.slug} href={`/${locale}/projects/${p.slug}`} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-surface">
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

        {/* Services */}
        <Reveal className="mt-12 sm:mt-16">
          <section>
            <SectionHead
              title={t(locale, "services")}
              watermark="Services"
              action={<Link href={`/${locale}/services`} className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-accent lg:min-h-0">{t(locale, "viewAll")} →</Link>}
            />
            <ServiceBlock services={services.slice(0, 4)} locale={locale} noServicesText={t(locale, "noServices")} />
          </section>
        </Reveal>

        {/* Collaborate (redesign v6): monochrome card, not an orange slab —
            the only amber is the "E." mark and the button. */}
        <Reveal className="mt-12 sm:mt-16">
          {/* CTA border (redesign v8): react-bits StarBorder — the card's
              own border becomes the animated amber ring (inner supplies
              the card background, so the section's own border/bg go). */}
          <StarBorder className="rounded-2xl">
            <section className="relative overflow-hidden rounded-2xl px-6 py-10 sm:px-10">
              <p aria-hidden className="font-display text-sm font-black tracking-[0.2em] text-accent">E.</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{t(locale, "collaborateTitle")}</h2>
              <p className="mt-3 max-w-xl leading-relaxed text-muted">{t(locale, "collaborateBody")}</p>
              <ShimmerButton href={`/${locale}/contact`} className="mt-6">
                {t(locale, "contactMe")} <ArrowRight size={16} />
              </ShimmerButton>
            </section>
          </StarBorder>
        </Reveal>

        {/* Collaboration referral: introduce Wei with verified facts only and
            invite visitors to recommend him. */}
        <Reveal className="mt-12 pb-16 sm:mt-16">
          <ReferralSection locale={locale} />
        </Reveal>
      </div>
    </div>
  );
}
