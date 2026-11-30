// Server-only public data access. Every query is wrapped so a missing/unreachable
// database yields a real empty state instead of crashing the page or inventing data.
import { eq, desc, asc, and, isNull } from "drizzle-orm";
import { getDb } from "./db";
import { projects, projectTranslations, projectCategories, skills, skillCategories, services, siteSettings, projectImages } from "./db/schema";
import type { Locale } from "./i18n";

export type PublicProjectRow = {
  id: string; slug: string; status: string; coverImageUrl: string | null; techStack: string[] | null;
  categorySlug: string | null; demoUrl: string | null; demoStatus: string; demoStatusMessageZh: string | null; demoStatusMessageEn: string | null;
  githubUrl: string | null; videoUrl: string | null;
  featured: boolean; showOnHome: boolean; sortOrder: number; createdAt: Date;
  title: string; subtitle: string | null; summary: string | null; background: string | null;
  problem: string | null; purpose: string | null; features: string | null; myRole: string | null;
  process: string | null; outcome: string | null; seoTitle: string | null; seoDescription: string | null;
};

export async function getPublicProjects(locale: Locale): Promise<PublicProjectRow[]> {
  try {
    const db = getDb();
    const rows = await db.select({
      id: projects.id, slug: projects.slug, status: projects.status, coverImageUrl: projects.coverImageUrl,
      techStack: projects.techStack, demoUrl: projects.demoUrl, demoStatus: projects.demoStatus,
      demoStatusMessageZh: projects.demoStatusMessageZh, demoStatusMessageEn: projects.demoStatusMessageEn,
      githubUrl: projects.githubUrl, videoUrl: projects.videoUrl,
      featured: projects.featured, showOnHome: projects.showOnHome, sortOrder: projects.sortOrder, createdAt: projects.createdAt,
      seoTitle: projects.seoTitle, seoDescription: projects.seoDescription,
      categorySlug: projectCategories.slug,
      title: projectTranslations.title, subtitle: projectTranslations.subtitle, summary: projectTranslations.summary,
      background: projectTranslations.background, problem: projectTranslations.problem, purpose: projectTranslations.purpose,
      features: projectTranslations.features, myRole: projectTranslations.myRole, process: projectTranslations.process, outcome: projectTranslations.outcome,
    }).from(projects)
      .leftJoin(projectTranslations, and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, locale)))
      .leftJoin(projectCategories, eq(projectCategories.id, projects.categoryId))
      .where(isNull(projects.deletedAt))
      .orderBy(asc(projects.sortOrder), desc(projects.createdAt));
    return rows.filter((r) => {
      if (r.status === "published") return true;
      if (r.status === "in_development") return true; // filtered by flag below using raw query — see note
      return false;
    }).map((r) => ({ ...r, title: r.title ?? r.slug, techStack: (r.techStack as string[] | null) ?? [] }));
  } catch { return []; }
}

// Correct public-visibility filter (published, or in-development + flagged public).
export async function getVisibleProjects(locale: Locale): Promise<PublicProjectRow[]> {
  const all = await getPublicProjects(locale);
  // getPublicProjects cannot see isPublicWhenInDevelopment in its select; re-check via DB when available.
  try {
    const db = getDb();
    const flags = await db.select({ slug: projects.slug, status: projects.status, flag: projects.isPublicWhenInDevelopment }).from(projects).where(isNull(projects.deletedAt));
    const map = new Map(flags.map((f) => [f.slug, f]));
    return all.filter((p) => { const f = map.get(p.slug); if (!f) return false; return f.status === "published" || (f.status === "in_development" && f.flag); });
  } catch { return all.filter((p) => p.status === "published"); }
}

export async function getProjectBySlug(locale: Locale, slug: string) {
  const list = await getVisibleProjects(locale);
  const p = list.find((x) => x.slug === slug) ?? null;
  if (!p) return null;
  let images: { url: string; altText: string | null }[] = [];
  try {
    images = await getDb().select({ url: projectImages.url, altText: projectImages.altText }).from(projectImages).where(eq(projectImages.projectId, p.id)).orderBy(asc(projectImages.sortOrder));
  } catch { images = []; }
  return { ...p, images };
}

export async function getSkills(locale: Locale) {
  try {
    const db = getDb();
    const rows = await db.select({ id: skills.id, name: skills.name, nameEn: skills.nameEn, icon: skills.icon, level: skills.level, descriptionZh: skills.descriptionZh, descriptionEn: skills.descriptionEn, categorySlug: skillCategories.slug, categoryZh: skillCategories.nameZh, categoryEn: skillCategories.nameEn, sortOrder: skills.sortOrder })
      .from(skills).leftJoin(skillCategories, eq(skillCategories.id, skills.categoryId))
      .where(eq(skills.isPublic, true)).orderBy(asc(skills.sortOrder));
    // Strictly per-locale: an English page must never fall back to Chinese
    // content — a missing English name/description renders empty instead.
    // (A Chinese-named skill with no English name yet renders no name at
    // all in en; the seed backfills nameEn for every such skill, and the
    // admin form asks for one on create.)
    const hasCjk = (s: string) => /[\u4e00-\u9fff]/.test(s);
    return rows.map((r) => ({
      ...r,
      name: locale === "zh-TW" ? r.name : (r.nameEn ?? (hasCjk(r.name) ? "" : r.name)),
      description: locale === "zh-TW" ? (r.descriptionZh ?? r.descriptionEn ?? "") : (r.descriptionEn ?? ""),
      category: locale === "zh-TW" ? (r.categoryZh ?? "其他") : (r.categoryEn ?? "Other"),
    }));
  } catch { return []; }
}

export async function getServices(locale: Locale) {
  try {
    const db = getDb();
    const rows = await db.select().from(services).where(eq(services.isPublic, true)).orderBy(asc(services.sortOrder));
    return rows.map((r) => ({ id: r.id, slug: r.slug, icon: r.icon, imageUrl: r.imageUrl, title: locale === "zh-TW" ? r.titleZh : r.titleEn, description: locale === "zh-TW" ? (r.descriptionZh ?? "") : (r.descriptionEn ?? ""), details: locale === "zh-TW" ? (r.detailsZh ?? "") : (r.detailsEn ?? "") }));
  } catch { return []; }
}

export async function getSetting(key: string): Promise<string | null> {
  try {
    const [row] = await getDb().select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
    return row?.value ?? null;
  } catch { return null; }
}

// Locale-aware setting read (valueZh / valueEn columns). English never
// falls back to a Chinese value — it returns "" instead (callers then show
// their default English text).
export async function getSettingLocalized(key: string, locale: Locale): Promise<string> {
  try {
    const [row] = await getDb().select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
    if (!row) return "";
    return locale === "zh-TW" ? (row.valueZh ?? row.value ?? "") : (row.valueEn ?? "");
  } catch { return ""; }
}

// --- Manual site status (Wei controls this himself from Admin → Settings) ---
// Why: Render + Supabase free tiers have usage limits and cold starts / rebuild
// waits, so the owner must be able to tell visitors the site is warming up,
// under maintenance, or temporarily offline — without touching code or deploy.
// Statuses: online | warming | maintenance | offline. Default: online.
// Cached in memory for 60s so every public page load does not hit the DB;
// a missing/unreachable DB always falls back to "online" (never blocks admin).
export type SiteStatus = "online" | "warming" | "maintenance" | "offline";
export const SITE_STATUSES: SiteStatus[] = ["online", "warming", "maintenance", "offline"];
export function isSiteStatus(v: string | null | undefined): v is SiteStatus {
  return !!v && (SITE_STATUSES as string[]).includes(v);
}
export type SiteStatusInfo = { status: SiteStatus; messageZh: string | null; messageEn: string | null };
let statusCache: { at: number; info: SiteStatusInfo } | null = null;
export async function getSiteStatus(): Promise<SiteStatusInfo> {
  const now = Date.now();
  if (statusCache && now - statusCache.at < 60_000) return statusCache.info;
  const fallback: SiteStatusInfo = { status: "online", messageZh: null, messageEn: null };
  try {
    const [status, zh, en] = await Promise.all([getSetting("site_status"), getSetting("status_message_zh"), getSetting("status_message_en")]);
    const info: SiteStatusInfo = { status: isSiteStatus(status) ? status : "online", messageZh: zh, messageEn: en };
    statusCache = { at: now, info };
    return info;
  } catch { return fallback; }
}
export async function getAbout(locale: Locale) {
  const keys = ["display_name", "title", "bio", "philosophy", "hero_text", "availability"];
  const out: Record<string, string> = {};
  for (const k of keys) {
    try {
      const [row] = await getDb().select().from(siteSettings).where(eq(siteSettings.key, k)).limit(1);
      // Strictly per-locale: English never falls back to a Chinese value.
      out[k] = locale === "zh-TW" ? (row?.valueZh ?? row?.value ?? "") : (row?.valueEn ?? "");
    } catch { out[k] = ""; }
  }
  return out;
}
