import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import type { PublicProjectRow } from "@/lib/public-data";

// Timeline (redesign v6): only the two verifiable publish dates —
// StudyNova AI published 2026-12-05 and FLUXKIT published 2026-12-06,
// both confirmed by Wei (see scripts/seed.ts header comments). The dates
// are fixed facts, so they live here as constants; the titles and
// summaries come from the database, and an entry renders only if its
// project is actually published and visible — if either project were
// ever unpublished, its entry would disappear instead of going stale.
const PUBLISHED_ON: { slug: string; date: string }[] = [
  { slug: "studynova-ai", date: "2026-12-05" },
  { slug: "fluxkit", date: "2026-12-06" },
];
// Shared with ActivityGrid (src/components/home/ActivityGrid.tsx): the
// same two verified publish dates, rendered there as a month grid.
export { PUBLISHED_ON };

export default function Timeline({ projects, locale }: { projects: PublicProjectRow[]; locale: Locale }) {
  const entries = PUBLISHED_ON.flatMap((e) => {
    const p = projects.find((x) => x.slug === e.slug);
    return p ? [{ ...e, project: p }] : [];
  });
  if (entries.length === 0) return null;
  return (
    <ol className="relative space-y-8 border-l border-line pl-8">
      {entries.map((e) => (
        <li key={e.slug} className="relative">
          <span aria-hidden className="absolute -left-[37px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-paper" />
          <p className="font-display text-sm font-bold tracking-wider text-muted">
            <time dateTime={e.date}>{e.date}</time>
            <span className="mx-2 text-line" aria-hidden>|</span>
            <span className="uppercase">{t(locale, "timelinePublished")}</span>
          </p>
          <h3 className="mt-1 font-display text-xl font-bold leading-snug">
            <Link href={`/${locale}/projects/${e.project.slug}`} className="transition hover:text-accent">
              {e.project.title}
            </Link>
          </h3>
          {e.project.summary ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{e.project.summary}</p> : null}
        </li>
      ))}
    </ol>
  );
}
