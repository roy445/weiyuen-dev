import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { getVisibleProjects } from "@/lib/public-data";
import ProjectCard from "@/components/ProjectCard";
import EmptyNote from "@/components/EmptyNote";
import { getEffectiveTheme } from "@/lib/public-data";
import { Reveal } from "@/components/motion";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function ProjectsPage({ params, searchParams }: { params: { locale: string }; searchParams: { q?: string; category?: string; tag?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [all, themeInfo] = await Promise.all([getVisibleProjects(locale), getEffectiveTheme()]);
  const { theme } = themeInfo;
  const q = (searchParams.q ?? "").toLowerCase();
  const filtered = all.filter((p) => {
    if (searchParams.category && p.categorySlug !== searchParams.category) return false;
    if (searchParams.tag && !(p.techStack ?? []).some((x) => x.toLowerCase() === searchParams.tag!.toLowerCase())) return false;
    if (q && !(`${p.title} ${p.summary ?? ""}`.toLowerCase().includes(q))) return false;
    return true;
  });
  const tags = [...new Set(all.flatMap((p) => p.techStack ?? []))].slice(0, 20);
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t(locale, "projects")}</p>
      <h1 className="font-display mt-3 text-4xl font-bold sm:text-5xl">{t(locale, "projects")}</h1>
      <form method="get" className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input name="q" defaultValue={searchParams.q ?? ""} placeholder={locale === "zh-TW" ? "搜尋專案…" : "Search projects…"} className="sm:max-w-xs" />
        <select name="category" defaultValue={searchParams.category ?? ""} className="sm:max-w-xs">
          <option value="">{locale === "zh-TW" ? "所有分類" : "All categories"}</option>
          {Object.entries(CATEGORY_LABEL).map(([slug, l]) => (<option key={slug} value={slug}>{locale === "zh-TW" ? l.zh : l.en}</option>))}
        </select>
        <button className="btn-primary sm:w-auto">{locale === "zh-TW" ? "篩選" : "Filter"}</button>
        {(searchParams.q || searchParams.category || searchParams.tag) && <Link href={`/${locale}/projects`} className="btn-secondary">{locale === "zh-TW" ? "清除" : "Clear"}</Link>}
      </form>
      {tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{tags.map((tag) => (<Link key={tag} href={`/${locale}/projects?tag=${encodeURIComponent(tag)}`} className="rounded-full border border-line bg-card px-3 py-2 text-xs text-muted hover:border-accent">{tag}</Link>))}</div>}
      {filtered.length === 0 ? <div className="mt-8"><EmptyNote locale={locale} season={theme}>{t(locale, "noProjects")}</EmptyNote></div> : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((p, i) => (<Reveal key={p.id} delay={Math.min(i, 8) * 0.05}><ProjectCard p={p} locale={locale} /></Reveal>))}</div>
      )}
    </div>
  );
}
