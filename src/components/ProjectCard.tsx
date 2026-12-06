import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { DemoStatusBadge, StatusBadge, isDemoStatus } from "@/components/DemoStatus";
import { Spotlight, TiltCard } from "@/components/motion";
import { TapPress } from "@/components/anim/mobile/TapPress";
import styles from "./ProjectCard.module.css";

export type PublicProject = {
  slug: string; status: string; coverImageUrl: string | null; techStack: string[] | null;
  categorySlug: string | null; title: string; summary: string | null;
  demoUrl?: string | null; demoStatus?: string; demoStatusMessageZh?: string | null; demoStatusMessageEn?: string | null;
};
// Interactive card (redesign v4, references #2 / #3, checked against #7;
// magic card border glow added redesign v6, second-batch reference #4):
// subtle 3D tilt on pointer move (springs back, mouse-only, static under
// reduced motion / touch), a warm spotlight following the cursor, a
// mouse-following BORDER glow (the Magic UI magic card — see
// ProjectCard.module.css .magicCard; the border glow replaces the old
// hover:border-accent so the card never shows two amber borders), cover
// zoom + bottom scrim on hover/focus, and the existing .lift rise +
// .shine sweep. The card renders only what the caller passes in —
// getVisibleProjects() upstream — so no draft or invented project can
// appear here; this component hardcodes no project.
export default function ProjectCard({ p, locale }: { p: PublicProject; locale: Locale }) {
  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
  // Redesign v9, Part 1: on mobile the card presses (spring scale +
  // light haptic) — TiltCard/Spotlight are mouse-only, so a phone got
  // no feedback at all from a tap. On desktop TapPress renders a bare
  // fragment, so the card is byte-identical to v8.
  return (
    <TapPress className="h-full" scale={0.98}>
      <TiltCard max={4} className="h-full">
      <Spotlight className="h-full">
        <article className={`${styles.card} ${styles.magicCard} lift shine group h-full overflow-hidden rounded-2xl border border-line bg-card`}>
          <Link href={`/${locale}/projects/${p.slug}`} className="block h-full" aria-label={`${t(locale, "viewProject")}: ${p.title}`}>
            <div className={`${styles.scrim} relative aspect-[16/9] overflow-hidden bg-surface`}>
              {p.coverImageUrl ? (
                <Image src={p.coverImageUrl} alt={p.title} fill className={`${styles.zoom} object-cover`} sizes="(max-width: 768px) 100vw, 33vw" />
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
                {t(locale, "viewProject")} <ArrowRight size={15} className="transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        </article>
      </Spotlight>
      </TiltCard>
    </TapPress>
  );
}
