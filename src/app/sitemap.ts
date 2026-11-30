import type { MetadataRoute } from "next";
import { getVisibleProjects } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://weiyuen.dev";
  const entries: MetadataRoute.Sitemap = [];
  for (const locale of ["zh-TW", "en"]) {
    for (const path of ["", "/about", "/projects", "/skills", "/services", "/contact", "/privacy"]) {
      entries.push({ url: `${base}/${locale}${path}`, lastModified: new Date(), changeFrequency: "weekly", priority: path === "" ? 1 : 0.7 });
    }
  }
  // Published (and publicly-flagged in-development) projects only — drafts/archived never appear.
  for (const locale of ["zh-TW", "en"] as const) {
    const projects = await getVisibleProjects(locale);
    for (const p of projects) entries.push({ url: `${base}/${locale}/projects/${p.slug}`, lastModified: p.createdAt, changeFrequency: "monthly", priority: 0.8 });
  }
  return entries;
}
