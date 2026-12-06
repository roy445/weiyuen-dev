import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ExternalLink } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import type { PublicProjectRow } from "@/lib/public-data";
import { CATEGORY_LABEL } from "@/lib/utils";
import { DemoStatusBadge, DemoStatusNote, isDemoStatus } from "@/components/DemoStatus";
import { GalleryReveal } from "@/components/anim/GalleryReveal";
import { ClickSpark } from "@/components/anim/react-bits/ClickSpark";

// Featured project deep-dives (redesign v6): the real published projects,
// one full row each, cover alternating left/right. Every word comes from
// the database (seeded from the real READMEs in scripts/seed.ts) — title,
// subtitle, summary, background, tech stack, demo URL + live demo status,
// GitHub link only when the project actually has one.
//
// Highlights are parsed from the project's real `features` field: the seed
// separates feature groups with ；/; — but the same characters also appear
// inside parentheses (e.g. FLUXKIT's "AI 生成；修復／放大…" note), so the
// split is paren-aware (tracks () and （） depth) and only splits at depth
// 0. Nothing here is invented, and no project is hardcoded: the caller
// passes the published projects and this renders at most the first two.
function splitFeatures(raw: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of raw) {
    if (ch === "(" || ch === "（") depth += 1;
    if (ch === ")" || ch === "）") depth = Math.max(0, depth - 1);
    if ((ch === "；" || ch === ";") && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function DeepDive({ p, locale, flip }: { p: PublicProjectRow; locale: Locale; flip: boolean }) {
  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
  const highlights = p.features ? splitFeatures(p.features).slice(0, 4) : [];
  const demoStatus = isDemoStatus(p.demoStatus) ? p.demoStatus : "online";
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="grid lg:grid-cols-2">
        {/* Cover reveal (redesign v8): GalleryReveal clip wipe on the real
            cover — no zoom, so it never fights the detail page's hover zoom. */}
        <GalleryReveal variant="cover" className={`relative aspect-[16/10] overflow-hidden bg-surface lg:aspect-auto lg:min-h-[320px] ${flip ? "lg:order-2" : ""}`}>
          {p.coverImageUrl ? (
            <Image src={p.coverImageUrl} alt={p.title} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
          ) : (
            <div className="flex h-full items-center justify-center px-4">
              <span className="text-center font-display text-2xl font-bold text-muted">{p.title}</span>
            </div>
          )}
        </GalleryReveal>
        <div className="flex flex-col p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">{cat ? (locale === "zh-TW" ? cat.zh : cat.en) : ""}</span>
            {p.demoUrl ? <DemoStatusBadge status={demoStatus} locale={locale} /> : null}
          </div>
          <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{p.title}</h3>
          {p.subtitle ? <p className="mt-1 text-sm font-medium text-accent">{p.subtitle}</p> : null}
          {p.summary ? <p className="mt-3 leading-relaxed text-muted">{p.summary}</p> : null}
          {highlights.length > 0 ? (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{t(locale, "deepDiveHighlights")}</p>
              <ul className="mt-2.5 space-y-2">
                {highlights.map((h, i) => (
                  <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                    <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span className="line-clamp-3">{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {p.techStack?.length ? (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {p.techStack.slice(0, 6).map((tag) => (
                <span key={tag} className="rounded-md bg-surface px-2 py-0.5 text-xs text-muted">{tag}</span>
              ))}
            </div>
          ) : null}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
            {p.demoUrl ? (
              demoStatus === "offline" ? (
                <span className="inline-flex min-h-11 cursor-not-allowed items-center gap-1.5 rounded-full bg-surface px-5 py-2.5 text-sm font-medium text-muted">
                  <ExternalLink size={15} aria-hidden /> {t(locale, "demoDisabled")}
                </span>
              ) : (
                <ClickSpark><a href={p.demoUrl} target="_blank" rel="noreferrer" className="btn-primary">
                  <ExternalLink size={15} aria-hidden /> {t(locale, "demoVisit")}
                </a></ClickSpark>
              )
            ) : null}
            <Link href={`/${locale}/projects/${p.slug}`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent">
              {t(locale, "viewProject")} <ArrowRight size={15} aria-hidden />
            </Link>
            {p.githubUrl ? (
              <ClickSpark><a href={p.githubUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-muted">
                {t(locale, "deepDiveGithub")} <ArrowUpRight size={15} aria-hidden />
              </a></ClickSpark>
            ) : null}
          </div>
          {p.demoUrl && demoStatus !== "online" ? (
            <DemoStatusNote status={demoStatus} locale={locale} messageZh={p.demoStatusMessageZh} messageEn={p.demoStatusMessageEn} />
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function FeaturedDeepDive({ projects, locale }: { projects: PublicProjectRow[]; locale: Locale }) {
  return (
    <div className="space-y-6">
      {projects.map((p, i) => (
        <DeepDive key={p.slug} p={p} locale={locale} flip={i % 2 === 1} />
      ))}
    </div>
  );
}
