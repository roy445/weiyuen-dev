import { clsx, type ClassValue } from "clsx";
export const cn = (...inputs: ClassValue[]) => clsx(...inputs);
export function slugify(s: string) { return s.toLowerCase().trim().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "project"; }
export function publicId(): string { return "MSG-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(); }
export function isPublicProject(status: string, isPublicWhenInDev: boolean) {
  return status === "published" || (status === "in_development" && isPublicWhenInDev);
}
export const PROJECT_CATEGORIES = ["web", "ai", "app", "uiux", "tools", "experimental", "other"] as const;
export const CATEGORY_LABEL: Record<string, { zh: string; en: string }> = {
  web: { zh: "Web Development", en: "Web Development" },
  ai: { zh: "AI Projects", en: "AI Projects" },
  app: { zh: "Application Development", en: "Application Development" },
  uiux: { zh: "UI/UX Design", en: "UI/UX Design" },
  tools: { zh: "Developer Tools", en: "Developer Tools" },
  experimental: { zh: "Experimental Projects", en: "Experimental Projects" },
  other: { zh: "Other", en: "Other" },
};
export const SERVICE_TYPES = ["website", "ai", "ui", "feature", "frontend", "collaboration"] as const;
