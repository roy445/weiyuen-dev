import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import type { PublicProjectRow } from "@/lib/public-data";
import { PUBLISHED_ON } from "@/components/home/Timeline";

// Publish-activity visual (redesign v6, second-batch reference #1
// ncdai/chanhdai.com — the GitHub contribution heatmap, honest edition).
//
// chanhdai shows a full year of real GitHub contributions. En.DEV has no
// GitHub activity wired and must not invent any, so this is the smallest
// honest equivalent: a single December 2026 month grid in which ONLY the
// two verified publish days are lit (StudyNova AI 2026-12-05, FLUXKIT
// 2026-12-06 — the same constants Timeline.tsx renders as a list). Every
// other day is an empty muted cell, and the note underneath says so
// plainly. December 1, 2026 was a Tuesday, so the grid starts with one
// blank cell (Monday). No animation, no counts beyond the two real
// dates; a lit cell links to its project. Renders nothing if neither
// project is published.
const DAYS_IN_MONTH = 31;
const FIRST_DAY_OFFSET = 1; // 2026-12-01 is a Tuesday; Monday-first grid.

export default function ActivityGrid({ projects, locale }: { projects: PublicProjectRow[]; locale: Locale }) {
  const entries = PUBLISHED_ON.flatMap((e) => {
    const p = projects.find((x) => x.slug === e.slug);
    return p ? [{ ...e, project: p, day: Number(e.date.slice(-2)) }] : [];
  });
  if (entries.length === 0) return null;
  const byDay = new Map(entries.map((e) => [e.day, e]));
  const dowKeys = ["activityDowMon", "activityDowTue", "activityDowWed", "activityDowThu", "activityDowFri", "activityDowSat", "activityDowSun"];
  const cells: (number | null)[] = [...Array(FIRST_DAY_OFFSET).fill(null), ...Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1)];
  return (
    <div>
      <h3 className="font-display text-lg font-bold leading-snug">{t(locale, "activityTitle")}</h3>
      <p className="mt-1 text-sm text-muted">{t(locale, "activityMonth")}</p>
      <div className="mt-4 grid grid-cols-7 gap-1.5" role="grid" aria-label={`${t(locale, "activityTitle")} — ${t(locale, "activityMonth")}`}>
        {dowKeys.map((k) => (
          <p key={k} className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">{t(locale, k)}</p>
        ))}
        {cells.map((day, i) => {
          if (day === null) return <span key={`blank-${i}`} aria-hidden />;
          const e = byDay.get(day);
          if (!e) {
            return (
              <span key={day} className="flex aspect-square items-center justify-center rounded-md bg-surface text-xs text-muted/60" aria-label={`${day}`}>
                {day}
              </span>
            );
          }
          return (
            <Link
              key={day}
              href={`/${locale}/projects/${e.project.slug}`}
              className="flex aspect-square min-h-11 flex-col items-center justify-center rounded-md border border-accent bg-accent-soft text-xs font-bold text-accent transition hover:bg-accent hover:text-onAccent"
              title={`${e.date} — ${e.project.title}`}
              aria-label={`${e.date} ${t(locale, "timelinePublished")}: ${e.project.title}`}
            >
              {day}
              <span aria-hidden className="mt-0.5 h-1.5 w-1.5 rounded-full bg-current" />
            </Link>
          );
        })}
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-muted">
        <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] border border-accent bg-accent-soft" />
        {t(locale, "activityLegendPublished")}
      </p>
      <p className="mt-1 text-sm leading-relaxed text-muted">{t(locale, "activityNote")}</p>
    </div>
  );
}
