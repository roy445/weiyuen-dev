// (Redesign v8: motion-primitives GlidingTabs filter the groups by
// category, and each group heading carries a CategoryMark — the
// lightweight SVG/CSS mark chosen instead of per-category Lottie art,
// which would have been decorative filler with no real asset.)
"use client";
import { useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import { GlidingTabs } from "@/components/anim/motion-primitives/GlidingTabs";
import { CategoryMark } from "@/components/anim/CategoryMark";

// Skills overview (redesign v6): a scannable companion to the 3D keyboard
// in the hero. Same real data from the database — every public skill,
// grouped by its real category with an honest count per group — but as
// plain chips instead of a second set of description cards, so the page
// doesn't repeat all 51 descriptions. The readout panel on the keyboard
// above is where each skill is explained.
export type OverviewSkill = {
  id: string | number;
  name: string;
  category: string;
};

export default function SkillsOverview({ skills, locale }: { skills: OverviewSkill[]; locale: Locale }) {
  if (skills.length === 0) return null;
  const groups = new Map<string, OverviewSkill[]>();
  for (const s of skills) {
    const arr = groups.get(s.category) ?? [];
    arr.push(s);
    groups.set(s.category, arr);
  }
  const tabs = [...groups.entries()].map(([cat, items]) => ({ id: cat, label: cat, count: items.length }));
  const [activeId, setActiveId] = useState(tabs[0]?.id ?? "");
  const active = groups.get(activeId) ?? [];
  return (
    <div>
      <p className="text-sm text-muted">
        <span className="font-display text-lg font-extrabold text-ink">{skills.length}</span>{" "}
        {t(locale, "skillsTotalLabel")}
        <span className="mx-2 text-line" aria-hidden>|</span>
        <span className="font-display text-lg font-extrabold text-ink">{groups.size}</span>{" "}
        {t(locale, "skillsCategoriesLabel")}
      </p>
      <p className="mt-1 text-sm text-muted">{t(locale, "skillsOverviewNote")}</p>
      <div className="mt-6">
        <GlidingTabs tabs={tabs} activeId={activeId} onChange={setActiveId} ariaLabel="Filter skills by category" />
      </div>
      <div className="mt-6">
        <h3 className="mb-2.5 flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.22em] text-muted">
          <CategoryMark category={activeId} />
          <span>{activeId} <span className="text-accent">· {active.length}</span></span>
        </h3>
        <ul className="flex flex-wrap gap-2">
          {active.map((s) => (
            <li key={s.id} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm">
              {s.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
