import { notFound } from "next/navigation";
import { isLocale, t, type Locale, LEVEL_LABEL } from "@/lib/i18n";
import { getSkills } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function SkillsPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const skills = await getSkills(locale);
  const groups = new Map<string, typeof skills>();
  for (const s of skills) { const k = s.category; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(s); }
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold">{t(locale, "skills")}</h1>
      <p className="mt-2 text-sm text-muted">{locale === "zh-TW" ? "這裡只列出實際使用過的技術，不顯示虛構的熟練度百分比。" : "Only technologies actually used are listed — no invented proficiency percentages."}</p>
      {skills.length === 0 ? <div className="card mt-8 text-center text-sm text-muted">{t(locale, "noSkills")}</div> : (
        <div className="mt-8 space-y-10">{[...groups.entries()].map(([cat, list]) => (
          <section key={cat}><h2 className="text-lg font-semibold">{cat}</h2><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((s) => (<div key={s.id} className="card"><p className="font-semibold">{s.name}</p><p className="mt-1 text-xs font-medium text-accent">{LEVEL_LABEL[locale][s.level] ?? s.level}</p>{s.description ? <p className="mt-2 text-sm text-muted">{s.description}</p> : null}</div>))}</div></section>
        ))}</div>
      )}
    </div>
  );
}
