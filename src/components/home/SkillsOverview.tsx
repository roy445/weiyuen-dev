import { t, type Locale } from "@/lib/i18n";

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
      <div className="mt-6 space-y-6">
        {[...groups.entries()].map(([cat, items]) => (
          <div key={cat}>
            <h3 className="mb-2.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-muted">
              {cat} <span className="text-accent">· {items.length}</span>
            </h3>
            <ul className="flex flex-wrap gap-2">
              {items.map((s) => (
                <li key={s.id} className="rounded-full border border-line bg-card px-3 py-1.5 text-sm">
                  {s.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
