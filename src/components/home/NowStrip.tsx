"use client";
import { t, type Locale } from "@/lib/i18n";
import { NumberTicker } from "@/components/anim/magicui/NumberTicker";

// "Currently" strip (redesign v6): a full-bleed band right under the
// marquee with the site's live status. Every number is computed from the
// database by the page and passed in — nothing is hardcoded, so the strip
// can never go stale as projects, demos, or skills change. The latest
// release title and the availability line come from the same DB reads.
// (Redesign v8: the three counts roll in with magicui NumberTicker;
// client component now, values still server-passed and honest.)
export default function NowStrip({
  locale,
  publishedCount,
  demosOnline,
  skillsCount,
  latestTitle,
  availability,
}: {
  locale: Locale;
  publishedCount: number;
  demosOnline: number;
  skillsCount: number;
  latestTitle: string | null;
  availability: string;
}) {
  return (
    <section aria-label={t(locale, "nowTitle")} className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-site flex-wrap items-center gap-x-8 gap-y-3 px-4 py-4 sm:px-6">
        <p className="flex items-center gap-2 font-display text-sm font-black uppercase tracking-[0.2em] text-accent">
          <span className="pulse-dot-ok h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
          {t(locale, "nowTitle")}
        </p>
        <p className="text-sm">
          <span className="font-display text-lg font-extrabold"><NumberTicker value={publishedCount} /></span>{" "}
          <span className="text-muted">{t(locale, "statProjects")}</span>
        </p>
        <p className="text-sm">
          <span className="font-display text-lg font-extrabold"><NumberTicker value={demosOnline} /></span>{" "}
          <span className="text-muted">{t(locale, "statDemosOnline")}</span>
        </p>
        <p className="text-sm">
          <span className="font-display text-lg font-extrabold"><NumberTicker value={skillsCount} /></span>{" "}
          <span className="text-muted">{t(locale, "statSkills")}</span>
        </p>
        {latestTitle ? (
          <p className="min-w-0 truncate text-sm">
            <span className="text-muted">{t(locale, "nowLatestLabel")}{locale === "zh-TW" ? "：" : ": "}</span>
            <span className="font-medium">{latestTitle}</span>
          </p>
        ) : null}
        {availability ? (
          <p className="min-w-0 truncate text-sm text-muted">
            {t(locale, "availabilityLabel")}{locale === "zh-TW" ? "：" : ": "}{availability}
          </p>
        ) : null}
      </div>
    </section>
  );
}
