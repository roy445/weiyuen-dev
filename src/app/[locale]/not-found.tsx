import Link from "next/link";
import { isLocale, type Locale } from "@/lib/i18n";

// 404 page (redesign v2, new): dark minimal, big outlined 404, real links
// back home / to projects. No mascot, no invented content.
export default function NotFound({ params }: { params?: { locale: string } }) {
  // params is undefined when Next renders this boundary after notFound()
  // is thrown from a child page (e.g. a missing project slug) — fall back
  // to zh-TW instead of crashing the render (found 2026-12-06, v3 check).
  const locale: Locale = params && isLocale(params.locale) ? (params.locale as Locale) : "zh-TW";
  const zh = locale === "zh-TW";
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-site flex-col items-center justify-center px-4 pb-16 pt-24 text-center sm:px-6 sm:pt-28">
      <span aria-hidden className="hero-outline select-none font-display text-[26vw] font-black leading-none sm:text-[10rem]">404</span>
      <h1 className="mt-4 font-display text-3xl font-black tracking-[-0.03em] sm:text-4xl">{zh ? "找不到這個頁面" : "Page not found"}</h1>
      <p className="mt-3 max-w-md leading-relaxed text-muted">
        {zh ? "這個頁面不存在，或是已經移動了。回到首頁，或看看作品集。" : "This page doesn't exist, or it has moved. Head back home, or take a look at the projects."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href={`/${locale}`} className="btn-primary">{zh ? "回到首頁" : "Back home"}</Link>
        <Link href={`/${locale}/projects`} className="btn-secondary">{zh ? "查看作品" : "View projects"}</Link>
      </div>
    </div>
  );
}
