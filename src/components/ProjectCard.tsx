import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { DemoStatusBadge, StatusBadge, isDemoStatus } from "@/components/DemoStatus";

export type PublicProject = {
  slug: string; status: string; coverImageUrl: string | null; techStack: string[] | null;
  categorySlug: string | null; title: string; summary: string | null;
  demoUrl?: string | null; demoStatus?: string; demoStatusMessageZh?: string | null; demoStatusMessageEn?: string | null;
};
// Whole-card link (redesign v2): rounded-2xl, 1px border, soft lift +
// light sweep on hover, font-display cover placeholder, a status pill and
// a demo-status pill for every state, rounded-md tags, and an accent
// "view project →" row at the bottom.
export default function ProjectCard({ p, locale }: { p: PublicProject; locale: Locale }) {
  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
  return (
    <article className="lift shine group overflow-hidden rounded-2xl border border-line bg-card hover:border-accent">
      <Link href={`/${locale}/projects/${p.slug}`} className="block" aria-label={`${t(locale, "viewProject")}: ${p.title}`}>
        <div className="relative aspect-[16/9] overflow-hidden bg-surface">
          {p.coverImageUrl ? (
            <Image src={p.coverImageUrl} alt={p.title} fill className="object-cover transition duration-500 ease-out group-hover:scale-[1.02]" sizes="(max-width: 768px) 100vw, 33vw" />
          ) : (
            <div className="flex h-full items-center justify-center px-4">
              <span className="text-center font-display text-2xl font-bold text-muted">{p.title}</span>
            </div>
          )}
        </div>
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">{cat ? (locale === "zh-TW" ? cat.zh : cat.en) : ""}</span>
            <StatusBadge status={p.status} locale={locale} />
            {p.demoUrl && isDemoStatus(p.demoStatus) ? <DemoStatusBadge status={p.demoStatus} locale={locale} /> : null}
          </div>
          <h3 className="mt-2 break-words font-display text-xl font-bold leading-snug tracking-tight">{p.title}</h3>
          {p.summary && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{p.summary}</p>}
          {p.techStack?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">{p.techStack.slice(0, 5).map((tag) => (<span key={tag} className="rounded-md bg-surface px-2 py-0.5 text-xs text-muted">{tag}</span>))}</div>
          ) : null}
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-accent">
            {t(locale, "viewProject")} <ArrowRight size={15} />
          </span>
        </div>
      </Link>
    </article>
  );
}
