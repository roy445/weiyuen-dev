import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, ExternalLink, GitBranch, Power } from "lucide-react";
import { isLocale, type Locale, t } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { getProjectBySlug, getVisibleProjects } from "@/lib/public-data";
import { Reveal, DecodeText, Spotlight } from "@/components/motion";
import { GalleryReveal } from "@/components/anim/GalleryReveal";
import ProjectCard from "@/components/ProjectCard";
import { DemoStatusBadge, DemoStatusNote, StatusBadge, isDemoStatus } from "@/components/DemoStatus";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getProjectBySlug(params.locale as Locale, params.slug);
  if (!p) return {};
  return { title: p.seoTitle || `${p.title} — En.DEV`, description: p.seoDescription || p.summary || undefined, openGraph: { title: p.title, description: p.summary || undefined, images: p.coverImageUrl ? [p.coverImageUrl] : [] } };
}
// Detail section (redesign v3): every section carries its faint
// wide-tracked uppercase English watermark behind the heading.
function Section({ title, body, wm }: { title: string; body: string | null; wm: string }) {
  if (!body) return null;
  return (<Reveal><section className="relative mt-10"><span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-5xl font-black uppercase leading-none sm:text-6xl">{wm}</span><div className="relative"><DecodeText as="h2" text={title} className="font-display text-3xl font-extrabold sm:text-4xl" /></div><p className="mt-3 whitespace-pre-line break-words leading-relaxed text-muted">{body}</p></section></Reveal>);
}
export default async function ProjectDetailPage({ params }: { params: { locale: string; slug: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const p = await getProjectBySlug(locale, params.slug);
  if (!p) notFound();
  const all = await getVisibleProjects(locale);
  const idx = all.findIndex((x) => x.slug === p.slug);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const related = all.filter((x) => x.slug !== p.slug && x.categorySlug === p.categorySlug).slice(0, 3);
  const zh = locale === "zh-TW";
  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
  // Per-project demo-link status: the demo site runs on a free tier and may
  // be cooling / waking / offline. The link stays clickable while
  // cooling/waking (with a note); offline disables it.
  const demoStatus = isDemoStatus(p.demoStatus) ? p.demoStatus : "online";
  return (
    <article className="relative mx-auto max-w-3xl overflow-hidden px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
      <span aria-hidden className="watermark pointer-events-none absolute -top-1 left-0 select-none whitespace-nowrap font-display text-[17vw] font-black uppercase leading-none sm:text-[8.5rem]">Project</span>
      <Link href={`/${locale}/projects`} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent">
        <ArrowLeft size={15} /> {t(locale, "backToProjects")}
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted">{cat ? (zh ? cat.zh : cat.en) : ""}</span>
        <StatusBadge status={p.status} locale={locale} />
        {p.demoUrl ? <DemoStatusBadge status={demoStatus} locale={locale} /> : null}
        {p.techStack?.map((tag) => (
          <span key={tag} className="rounded-md bg-surface px-2 py-0.5 text-xs text-muted">{tag}</span>
        ))}
      </div>
      <h1 className="font-display relative mt-3 break-words text-5xl font-black leading-tight tracking-[-0.03em] sm:text-6xl">{p.title}</h1>
      {p.subtitle ? <p className="font-display mt-2 text-xl text-muted">{p.subtitle}</p> : null}
      {/* Gallery treatment (redesign v4, minimal): cover gets the cursor
          spotlight + a gentle hover zoom; gallery images get the same
          zoom. No new images — only the real cover / project images. */}
      {p.coverImageUrl ? <GalleryReveal variant="cover"><Spotlight><div className="group relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-surface"><Image src={p.coverImageUrl} alt={p.title} fill className="object-cover transition duration-500 ease-out motion-safe:group-hover:scale-[1.03]" sizes="100vw" priority /></div></Spotlight></GalleryReveal> : null}
      {p.images.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">{p.images.map((img, i) => (<GalleryReveal key={img.url} variant="thumb" delay={i * 90}><div className="group relative aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-surface"><Image src={img.url} alt={img.altText ?? p.title} fill className="object-cover transition duration-500 ease-out motion-safe:group-hover:scale-[1.03]" sizes="50vw" loading="lazy" /></div></GalleryReveal>))}</div>}
      <div className="mt-8">
        {p.demoUrl ? (
          <div className="flex flex-wrap items-center gap-3">
            {demoStatus === "offline" ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-4 py-2.5 text-sm font-medium text-muted" aria-disabled="true">
                <Power size={15} /> {t(locale, "demoBadgeOffline")}
              </span>
            ) : (
              <a href={p.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-onAccent transition hover:opacity-90">
                <ExternalLink size={15} /> {t(locale, "demoVisit")}
              </a>
            )}
            {p.githubUrl ? (
              <a href={p.githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-4 py-2.5 text-sm font-medium">
                <GitBranch size={15} /> GitHub
              </a>
            ) : null}
          </div>
        ) : null}
        {p.demoUrl && demoStatus !== "online" ? (
          <DemoStatusNote status={demoStatus} locale={locale} messageZh={p.demoStatusMessageZh} messageEn={p.demoStatusMessageEn} />
        ) : null}
        {p.demoUrl && demoStatus === "offline" ? (
          <p className="mt-2 text-sm"><Link href={`/${locale}/contact`} className="font-medium text-accent hover:underline">{t(locale, "contactMe")} →</Link></p>
        ) : null}
      </div>
      {p.videoUrl ? <div className="mt-8"><video src={p.videoUrl} controls className="w-full rounded-xl border border-line" /></div> : null}
      <Section title={zh ? "專案背景" : "Background"} wm="Background" body={p.background} />
      <Section title={zh ? "解決的問題" : "Problem"} wm="Problem" body={p.problem} />
      <Section title={zh ? "開發目的" : "Purpose"} wm="Purpose" body={p.purpose} />
      <Section title={zh ? "功能說明" : "Features"} wm="Features" body={p.features} />
      <Section title={zh ? "我負責的工作" : "My Role"} wm="My Role" body={p.myRole} />
      <Section title={zh ? "開發過程" : "Process"} wm="Process" body={p.process} />
      <Section title={zh ? "開發成果" : "Outcome"} wm="Outcome" body={p.outcome} />
      {p.techStack?.length ? <section className="relative mt-10"><span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-5xl font-black uppercase leading-none sm:text-6xl">Tech Stack</span><div className="relative"><DecodeText as="h2" text={zh ? "技術架構" : "Tech Stack"} className="font-display text-3xl font-extrabold sm:text-4xl" /></div><div className="mt-3 flex flex-wrap gap-1.5">{p.techStack.map((x) => (<span key={x} className="rounded-md bg-surface px-2 py-0.5 text-xs text-muted">{x}</span>))}</div></section> : null}
      {related.length > 0 && (
        <section className="relative mt-14">
          <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-5xl font-black uppercase leading-none sm:text-6xl">Related</span>
          <div className="relative mb-6"><DecodeText as="h2" text={zh ? "相關專案" : "Related Projects"} className="font-display text-3xl font-extrabold sm:text-4xl" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {related.map((r) => (<ProjectCard key={r.slug} p={r} locale={locale} />))}
          </div>
        </section>
      )}
      <nav className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6" aria-label="Project navigation">
        {prev ? (
          <Link href={`/${locale}/projects/${prev.slug}`} className="inline-flex min-w-0 items-center gap-1.5 break-words text-left text-sm font-medium text-accent">
            <ArrowLeft size={15} className="shrink-0" /> {t(locale, "prevProject")}{zh ? "：" : ": "}{prev.title}
          </Link>
        ) : <span />}
        {next ? (
          <Link href={`/${locale}/projects/${next.slug}`} className="inline-flex min-w-0 items-center gap-1.5 break-words text-right text-sm font-medium text-accent">
            {t(locale, "nextProject")}{zh ? "：" : ": "}{next.title} <ArrowRight size={15} className="shrink-0" />
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
