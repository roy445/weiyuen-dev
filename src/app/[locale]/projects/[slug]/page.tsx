import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, ExternalLink, GitBranch, Power } from "lucide-react";
import { isLocale, type Locale, t } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { getProjectBySlug, getVisibleProjects } from "@/lib/public-data";
import { Reveal, DecodeText } from "@/components/motion";
import ProjectCard from "@/components/ProjectCard";
import { DemoStatusBadge, DemoStatusNote, StatusBadge, isDemoStatus } from "@/components/DemoStatus";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getProjectBySlug(params.locale as Locale, params.slug);
  if (!p) return {};
  return { title: p.seoTitle || `${p.title} — WEIYUEN.DEV`, description: p.seoDescription || p.summary || undefined, openGraph: { title: p.title, description: p.summary || undefined, images: p.coverImageUrl ? [p.coverImageUrl] : [] } };
}
function Section({ title, body }: { title: string; body: string | null }) {
  if (!body) return null;
  return (<Reveal><section className="mt-10"><DecodeText as="h2" text={title} className="font-display text-2xl font-bold" /><p className="mt-3 whitespace-pre-line break-words leading-relaxed text-muted">{body}</p></section></Reveal>);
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
    <article className="mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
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
      <h1 className="font-display mt-3 break-words text-4xl font-black leading-tight sm:text-5xl">{p.title}</h1>
      {p.subtitle ? <p className="font-display mt-2 text-xl text-muted">{p.subtitle}</p> : null}
      {p.coverImageUrl ? <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-surface"><Image src={p.coverImageUrl} alt={p.title} fill className="object-cover" sizes="100vw" priority /></div> : null}
      {p.images.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">{p.images.map((img) => (<div key={img.url} className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-surface"><Image src={img.url} alt={img.altText ?? p.title} fill className="object-cover" sizes="50vw" loading="lazy" /></div>))}</div>}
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
      <Section title={zh ? "專案背景" : "Background"} body={p.background} />
      <Section title={zh ? "解決的問題" : "Problem"} body={p.problem} />
      <Section title={zh ? "開發目的" : "Purpose"} body={p.purpose} />
      <Section title={zh ? "功能說明" : "Features"} body={p.features} />
      <Section title={zh ? "我負責的工作" : "My Role"} body={p.myRole} />
      <Section title={zh ? "開發過程" : "Process"} body={p.process} />
      <Section title={zh ? "開發成果" : "Outcome"} body={p.outcome} />
      {p.techStack?.length ? <section className="mt-10"><DecodeText as="h2" text={zh ? "技術架構" : "Tech Stack"} className="font-display text-2xl font-bold" /><div className="mt-3 flex flex-wrap gap-1.5">{p.techStack.map((x) => (<span key={x} className="rounded-md bg-surface px-2 py-0.5 text-xs text-muted">{x}</span>))}</div></section> : null}
      {related.length > 0 && (
        <section className="mt-14">
          <DecodeText as="h2" text={zh ? "相關專案" : "Related Projects"} className="font-display mb-6 text-2xl font-bold" />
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
