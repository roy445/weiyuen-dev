import Link from "next/link";

// Root 404 (no locale in the URL): dark minimal, links to both locales.
// Next.js renders this for unmatched top-level routes.
export default function RootNotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-site flex-col items-center justify-center px-4 text-center sm:px-6">
      <span aria-hidden className="hero-outline select-none font-display text-[26vw] font-black leading-none sm:text-[10rem]">404</span>
      <h1 className="mt-4 font-display text-3xl font-black tracking-[-0.03em] sm:text-4xl">Page not found · 找不到這個頁面</h1>
      <p className="mt-3 max-w-md leading-relaxed text-muted">This page doesn&apos;t exist, or it has moved.</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/zh-TW" className="btn-primary">首頁</Link>
        <Link href="/en" className="btn-secondary">Home</Link>
      </div>
    </div>
  );
}
