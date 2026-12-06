import Link from "next/link";
import { headers } from "next/headers";
import { isLocale, type Locale } from "@/lib/i18n";

// Root 404 (no locale in the URL): dark minimal, links to both locales.
// Next.js renders this for unmatched top-level routes.
// When the unmatched URL itself starts with a valid locale (e.g.
// /en/this-page-does-not-exist), render in THAT locale instead of the
// bilingual fallback — otherwise an /en visitor sees Chinese on their
// 404 page (found 2026-12-06, v4 check). A truly locale-less URL keeps
// the bilingual version with links to both locales. The x-pathname
// header is set by the middleware (same pattern as src/app/layout.tsx
// and [locale]/not-found.tsx); any failure keeps the bilingual version.
export default function RootNotFound() {
  let locale: Locale | null = null;
  try {
    const first = (headers().get("x-pathname") ?? "").split("/")[1];
    if (isLocale(first)) locale = first as Locale;
  } catch { /* keep bilingual fallback */ }
  const zh = locale === "zh-TW";
  return (
    <div className="mx-auto flex min-h-screen max-w-site flex-col items-center justify-center px-4 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">En.DEV</p>
      <span aria-hidden className="hero-outline mt-6 select-none font-display text-[26vw] font-black leading-none sm:text-[10rem]">404</span>
      <h1 className="mt-4 font-display text-3xl font-black tracking-[-0.03em] sm:text-4xl">
        {locale === null ? "Page not found · 找不到這個頁面" : zh ? "找不到這個頁面" : "Page not found"}
      </h1>
      <p className="mt-3 max-w-md leading-relaxed text-muted">
        {locale === null
          ? "This page doesn't exist, or it has moved."
          : zh
            ? "這個頁面不存在，或是已經移動了。回到首頁，或看看作品集。"
            : "This page doesn't exist, or it has moved. Head back home, or take a look at the projects."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {locale === null ? (
          <>
            <Link href="/zh-TW" className="btn-primary">首頁</Link>
            <Link href="/en" className="btn-secondary">Home</Link>
          </>
        ) : (
          <>
            <Link href={`/${locale}`} className="btn-primary">{zh ? "回到首頁" : "Back home"}</Link>
            <Link href={`/${locale}/projects`} className="btn-secondary">{zh ? "查看作品" : "View projects"}</Link>
          </>
        )}
      </div>
    </div>
  );
}
