import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { isLocale, type Locale, t } from "@/lib/i18n";
import { getProjectBySlug, getVisibleProjects } from "@/lib/public-data";
import { Reveal } from "@/components/motion";
import { DemoStatusBadge, DemoStatusNote, isDemoStatus } from "@/components/DemoStatus";
import { SleepingMini } from "@/components/Mascot";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { locale: string; slug: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const p = await getProjectBySlug(params.locale as Locale, params.slug);
  if (!p) return {};
  return { title: p.seoTitle || `${p.title} — WEIYUEN.DEV`, description: p.seoDescription || p.summary || undefined, openGraph: { title: p.title, description: p.summary || undefined, images: p.coverImageUrl ? [p.coverImageUrl] : [] } };
}
function Section({ title, body }: { title: string; body: string | null }) {
  if (!body) return null;
  return (<Reveal><section className="mt-8"><h2 className="text-lg font-semibold">{title}</h2><p className="mt-2 whitespace-pre-line break-words leading-relaxed text-muted">{body}</p></section></Reveal>);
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
  return (
    <article className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <Link href={`/${locale}/projects`} className="text-sm text-accent hover:underline">← {t(locale, "backToProjects")}</Link>
      <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">{p.title}</h1>
      {p.subtitle ? <p className="mt-2 text-lg text-muted">{p.subtitle}</p> : null}
      {p.coverImageUrl ? <div className="frame-doodle relative mt-8 aspect-[16/9] overflow-hidden bg-[#FFF1D6]"><Image src={p.coverImageUrl} alt={p.title} fill className="object-cover" sizes="100vw" priority /></div> : null}
      {p.images.length > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">{p.images.map((img) => (<div key={img.url} className="frame-doodle2 relative aspect-[16/9] overflow-hidden bg-[#FFF1D6]"><Image src={img.url} alt={img.altText ?? p.title} fill className="object-cover" sizes="50vw" loading="lazy" /></div>))}</div>}
      <div className="mt-8">
        {(() => {
          // Per-project demo-link status: the demo site runs on a free tier
          // and may be cooling / waking / offline. The link stays clickable
          // while cooling/waking (with a note); offline disables it.
          const demoStatus = isDemoStatus(p.demoStatus) ? p.demoStatus : "online";
          if (!p.demoUrl) return null;
          return (
            <div className="flex flex-wrap items-center gap-3">
              {demoStatus === "offline" ? (
                <span className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-line bg-[#F3E9E2] px-5 py-2.5 text-sm font-medium text-muted" aria-disabled="true">
                  {t(locale, "demoDisabled")}
                </span>
              ) : (
                <a href={p.demoUrl} target="_blank" rel="noreferrer" className={demoStatus === "online" ? "btn-primary" : "btn-secondary"}>
                  {t(locale, "demoVisit")} →
                </a>
              )}
              {demoStatus !== "online" ? (<span className="inline-flex items-center gap-2"><DemoStatusBadge status={demoStatus} locale={locale} />{(demoStatus === "cooling" || demoStatus === "waking") && <SleepingMini size={28} locale={locale} />}</span>) : null}
              {p.githubUrl ? <a href={p.githubUrl} target="_blank" rel="noreferrer" className="btn-secondary">GitHub →</a> : null}
            </div>
          );
        })()}
        {p.demoUrl && isDemoStatus(p.demoStatus) && p.demoStatus !== "online" ? (
          <DemoStatusNote status={p.demoStatus} locale={locale} messageZh={p.demoStatusMessageZh} messageEn={p.demoStatusMessageEn} />
        ) : null}
        {p.demoUrl && isDemoStatus(p.demoStatus) && p.demoStatus === "offline" ? (
          <p className="mt-2 text-sm"><Link href={`/${locale}/contact`} className="font-medium text-accent hover:underline">{t(locale, "contactMe")} →</Link></p>
        ) : null}
      </div>
      {p.videoUrl ? <div className="mt-8"><video src={p.videoUrl} controls className="w-full rounded-3xl border border-line" /></div> : null}
      <Section title={zh ? "專案背景" : "Background"} body={p.background} />
      <Section title={zh ? "解決的問題" : "Problem"} body={p.problem} />
      <Section title={zh ? "開發目的" : "Purpose"} body={p.purpose} />
      <Section title={zh ? "功能說明" : "Features"} body={p.features} />
      <Section title={zh ? "我負責的工作" : "My Role"} body={p.myRole} />
      <Section title={zh ? "開發過程" : "Process"} body={p.process} />
      <Section title={zh ? "開發成果" : "Outcome"} body={p.outcome} />
      {p.techStack?.length ? <section className="mt-8"><h2 className="text-lg font-semibold">{zh ? "技術架構" : "Tech Stack"}</h2><div className="mt-2 flex flex-wrap gap-1.5">{p.techStack.map((x) => (<span key={x} className="rounded-full border border-line bg-card px-2.5 py-1 text-xs">{x}</span>))}</div></section> : null}
      {related.length > 0 && <section className="mt-12"><h2 className="text-lg font-semibold">{zh ? "相關專案" : "Related Projects"}</h2><div className="mt-4 flex flex-col gap-2">{related.map((r) => (<Link key={r.id} href={`/${locale}/projects/${r.slug}`} className="rounded-full border border-line bg-card px-4 py-3 text-sm font-medium hover:border-accent">{r.title}</Link>))}</div></section>}
      <nav className="mt-12 flex justify-between gap-4 border-t border-line pt-6 text-sm">
        {prev ? <Link href={`/${locale}/projects/${prev.slug}`} className="min-w-0 break-words text-accent hover:underline">← {prev.title}</Link> : <span />}
        {next ? <Link href={`/${locale}/projects/${next.slug}`} className="min-w-0 break-words text-right text-accent hover:underline">{next.title} →</Link> : <span />}
      </nav>
    </article>
  );
}
