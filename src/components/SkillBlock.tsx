import type { ReactNode } from "react";
import { Code2, Layout, Server, Database, BrainCircuit, Palette, Rocket, Wrench, Globe, Smartphone, Terminal, GitBranch, Image as ImageIcon } from "lucide-react";
import { LEVEL_LABEL, type Locale } from "@/lib/i18n";
import EmptyNote from "@/components/EmptyNote";
import type { ThemeId } from "@/lib/theme";

export type SkillItem = {
  id: string | number; name: string; icon?: string | null; level: string;
  description?: string | null; category: string;
};

const ICONS: Record<string, ReactNode> = {
  Code2: <Code2 size={22} />, Layout: <Layout size={22} />, Server: <Server size={22} />,
  Database: <Database size={22} />, BrainCircuit: <BrainCircuit size={22} />, Palette: <Palette size={22} />,
  Rocket: <Rocket size={22} />, Wrench: <Wrench size={22} />, Globe: <Globe size={22} />,
  Smartphone: <Smartphone size={22} />, Terminal: <Terminal size={22} />, GitBranch: <GitBranch size={22} />,
  Image: <ImageIcon size={22} />,
};

// Skills grouped by category (DEMO preview style): uppercase category
// heading, icon tile on an accent-soft square, honest level label in
// accent, description below. No percentages anywhere — the level label is
// the only proficiency signal.
export default function SkillBlock({ skills, locale, noSkillsText, season = "cute" }: { skills: SkillItem[]; locale: Locale; noSkillsText: string; season?: ThemeId }) {
  if (skills.length === 0) return <EmptyNote locale={locale} season={season}>{noSkillsText}</EmptyNote>;
  const groups = new Map<string, SkillItem[]>();
  for (const s of skills) {
    const arr = groups.get(s.category) ?? [];
    arr.push(s);
    groups.set(s.category, arr);
  }
  return (
    <div className="space-y-8">
      {[...groups.entries()].map(([cat, items]) => (
        <div key={cat}>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{cat}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((s) => (
              <div key={s.id} className="lift rounded-xl border border-line bg-card p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    {ICONS[s.icon ?? ""] ?? <Code2 size={22} />}
                  </span>
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-xs text-accent">{LEVEL_LABEL[locale][s.level] ?? s.level}</p>
                  </div>
                </div>
                {s.description ? <p className="mt-2.5 text-sm text-muted">{s.description}</p> : null}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
