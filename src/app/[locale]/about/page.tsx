import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap, MapPin, Mail, GitBranch } from "lucide-react";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getAbout, getSetting, getVisibleProjects, getSkills } from "@/lib/public-data";
import PageHead from "@/components/PageHead";
import { Reveal, SkillCloud, StaggerHeadline, TiltCard, CircularBadge } from "@/components/motion";
import { SplitHeadline } from "@/components/anim/gsap/SplitHeadline";
export const dynamic = "force-dynamic";
export default async function AboutPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [about, githubUrl, email, projects, skills] = await Promise.all([
    getAbout(locale), getSetting("github_url"), getSetting("contact_email"), getVisibleProjects(locale), getSkills(locale),
  ]);
  const hasContent = about.bio || about.philosophy || about.vision;
  return (
    <div>
      <PageHead
        kicker="About"
        title={locale === "zh-TW" ? "關於我" : "About Me"}
        watermark="About"
        intro={about.title ?? undefined}
      />
      <div className="mx-auto max-w-site px-4 pb-16 pt-10 sm:px-6">
        {!hasContent ? (
          <div className="card text-sm leading-relaxed text-muted">
            {locale === "zh-TW" ? "個人介紹尚未發布。這裡只會顯示本站確認過的內容，不會顯示未經確認的學歷或經歷。" : "This introduction has not been published yet. It will appear here once the site owner adds it — no unverified background is shown."}
          </div>
        ) : (
          <>
            {/* Bento grid: bio spans two columns, philosophy + vision beside
                it, fact cards + stats below, skill cloud last. Copy is
                Wei's own words, verbatim (see about-me-content.md). */}
            <div className="grid gap-4 md:grid-cols-3">
              {about.bio ? (
                <Reveal className="md:col-span-2">
                  {/* 3D-tilt profile card (redesign v4): no portrait exists,
                      so the intro content card itself tilts — mouse only,
                      static under reduced motion / touch. */}
                  <TiltCard max={4} className="h-full">
                    <section className="card h-full">
                      <h2 className="font-display text-lg font-bold tracking-tight">{locale === "zh-TW" ? "自我介紹" : "Introduction"}</h2>
                      <p className="mt-3 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.bio}</p>
                    </section>
                  </TiltCard>
                </Reveal>
              ) : null}
              <Reveal delay={90}>
                <section className="card h-full">
                  <h2 className="font-display text-lg font-bold tracking-tight">{t(locale, "schoolLabel")}</h2>
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted"><GraduationCap size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{t(locale, "schoolName")}</p>
                  <h2 className="font-display mt-5 text-lg font-bold tracking-tight">{t(locale, "locationLabel")}</h2>
                  <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted"><MapPin size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />{t(locale, "locationName")}</p>
                  {email ? (
                    <>
                      <h2 className="font-display mt-5 text-lg font-bold tracking-tight">{t(locale, "email")}</h2>
                      <p className="mt-3 flex items-start gap-2 text-sm leading-relaxed text-muted"><Mail size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden /><a href={`mailto:${email}`} className="break-all hover:text-accent">{email}</a></p>
                    </>
                  ) : null}
                  {githubUrl ? (
                    <a href={githubUrl} target="_blank" rel="noreferrer" className="btn-secondary mt-6"><GitBranch size={16} /> GitHub →</a>
                  ) : null}
                </section>
              </Reveal>
              {about.philosophy ? (
                <Reveal delay={120}>
                  <section className="card h-full">
                    <h2 className="font-display text-lg font-bold tracking-tight">{locale === "zh-TW" ? "開發理念" : "Philosophy"}</h2>
                    <p className="mt-3 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.philosophy}</p>
                  </section>
                </Reveal>
              ) : null}
              {about.vision ? (
                <Reveal delay={180}>
                  <section className="card h-full">
                    <h2 className="font-display text-lg font-bold tracking-tight">{locale === "zh-TW" ? "未來願景" : "Vision"}</h2>
                    <p className="mt-3 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.vision}</p>
                  </section>
                </Reveal>
              ) : null}
              <Reveal delay={240}>
                <section className="card flex h-full flex-col justify-center">
                  <dl className="flex gap-10">
                    <div>
                      <dt className="text-xs uppercase tracking-wider text-muted">{t(locale, "statProjects")}</dt>
                      <dd className="mt-1 font-display text-4xl font-extrabold">{projects.length}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wider text-muted">{t(locale, "statSkills")}</dt>
                      <dd className="mt-1 font-display text-4xl font-extrabold">{skills.length}</dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-sm leading-relaxed text-muted">
                    {locale === "zh-TW" ? "數字全部來自真實資料庫，沒有虛構的統計。" : "Every number comes from the real database — no invented statistics."}
                  </p>
                </section>
              </Reveal>
            </div>
            {/* Publish timeline (redesign v4): ONLY the two verifiable
                publish events, dates from scripts/seed.ts comments
                (StudyNova AI published 2026-12-05, FLUXKIT published
                2026-12-06). No other dates exist in the repo, so no
                other timeline items are shown — nothing is invented. */}
            <Reveal className="mt-12">
              <section className="relative">
                <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">Published</span>
                {/* Published heading (redesign v8): GSAP SplitText masked
                    rise — chars for CJK (no spaces to split on), words
                    for en. The other About headings keep StaggerHeadline. */}
                <div className="relative"><SplitHeadline as="h2" type={locale === "zh-TW" ? "chars" : "words"} text={locale === "zh-TW" ? "專案發佈" : "Published"} className="font-display text-3xl font-extrabold sm:text-4xl" /></div>
                <ol className="relative mt-8 space-y-6 border-l-2 border-line pl-6">
                  <li className="relative">
                    <span aria-hidden className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-accent bg-paper" />
                    <time dateTime="2026-12-05" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{locale === "zh-TW" ? "2026 年 12 月 5 日" : "Dec 5, 2026"}</time>
                    <p className="mt-1 font-display text-lg font-bold leading-snug">
                      <Link href={`/${locale}/projects/studynova-ai`} className="hover:text-accent">StudyNova AI</Link>
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{locale === "zh-TW" ? "第一個公開發佈的專案。" : "The first project published here."}</p>
                  </li>
                  <li className="relative">
                    <span aria-hidden className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-accent bg-paper" />
                    <time dateTime="2026-12-06" className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{locale === "zh-TW" ? "2026 年 12 月 6 日" : "Dec 6, 2026"}</time>
                    <p className="mt-1 font-display text-lg font-bold leading-snug">
                      <Link href={`/${locale}/projects/fluxkit`} className="hover:text-accent">FLUXKIT</Link>
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-muted">{locale === "zh-TW" ? "第二個公開發佈的專案。" : "The second project published here."}</p>
                  </li>
                </ol>
              </section>
            </Reveal>
            <div className="mt-10 flex justify-center">
              <CircularBadge />
            </div>
            <StaggerHeadline as="p" text="Think beyond. Build your ideas." className="font-hand mt-6 text-center text-4xl font-bold sm:text-5xl" />
            {skills.length > 0 ? (
              <Reveal className="mt-12">
                <section className="relative">
                  <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">Skills</span>
                  <div className="relative"><StaggerHeadline as="h2" text={t(locale, "skills")} className="font-display text-3xl font-extrabold sm:text-4xl" /></div>
                  <div className="mt-6">
                    <SkillCloud
                      items={skills.map((s) => ({ name: s.name, icon: s.icon }))}
                      pauseLabel={t(locale, "cloudPause")}
                      resumeLabel={t(locale, "cloudResume")}
                    />
                  </div>
                  <div className="mt-6 text-center">
                    <Link href={`/${locale}/skills`} className="inline-flex min-h-11 items-center text-sm font-medium text-accent">{t(locale, "viewAll")} →</Link>
                  </div>
                </section>
              </Reveal>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
