"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Globe } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import styles from "./nav.module.css";

// Floating capsule nav (redesign v2): a translucent pill centred at the
// top of the viewport, plain bold Archivo "En.DEV" wordmark (brand rename
// 2026-12-06) with an orange "E." mark — no mascot. STICKY (not fixed) so the warming/promo banner
// above it is never covered, and it floats while scrolling. Links keep
// the 3px accent underline sweep (.nav-link). On phones the links collapse
// into a dropdown panel under the capsule; every tap target is >= 44px.
export default function Nav({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const pathname = usePathname() ?? "";
  const rest = pathname.replace(/^\/(zh-TW|en)/, "") || "/";
  const links = [
    { href: `/${locale}`, label: t(locale, "home"), match: "/" },
    { href: `/${locale}/about`, label: t(locale, "about"), match: "/about" },
    { href: `/${locale}/projects`, label: t(locale, "projects"), match: "/projects" },
    { href: `/${locale}/skills`, label: t(locale, "skills"), match: "/skills" },
    { href: `/${locale}/services`, label: t(locale, "services"), match: "/services" },
    { href: `/${locale}/contact`, label: t(locale, "contact"), match: "/contact" },
  ];
  const other: Locale = locale === "zh-TW" ? "en" : "zh-TW";
  // Keep the admin locale in sync with the public language switcher: the
  // admin UI reads the same cookie (see src/lib/admin-i18n.ts), so going
  // from /en to /admin keeps the admin in English too.
  const syncAdminLocale = () => { try { document.cookie = `admin-locale=${other}; path=/; max-age=31536000`; } catch { /* cookies unavailable */ } };
  const isActive = (match: string) => match === "/" ? rest === "/" : rest === match || rest.startsWith(`${match}/`);
  return (
    <header className="sticky top-3 z-40 sm:top-4">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <div className={`${styles.enter} flex items-center justify-between gap-3 rounded-full border px-3 py-2 backdrop-blur transition-all duration-300 ${scrolled ? "border-line bg-paper/95 shadow-soft" : "border-line/70 bg-paper/80"}`}>
          <Link href={`/${locale}`} className="flex items-center gap-2 py-1.5 transition hover:opacity-80 lg:py-0" aria-label="En.DEV home">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent font-display text-base font-bold text-onAccent" aria-hidden>E.</span>
            {/* Wordmark (brand rename 2026-12-06, v4): "En.DEV", plain bold
                Archivo, same in both locales — the brand is never
                translated. No illustration, no decoration. */}
            <span className="font-display text-xl font-black leading-none tracking-tight">En.DEV</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={`nav-link rounded-lg px-3 py-3 text-sm font-medium lg:py-2 ${isActive(l.match) ? "active text-accent" : "text-muted hover:text-ink"}`}>{l.label}</Link>
            ))}
            {/* Language labels are ASCII-only (EN / ZH) so the switcher never
                shows CJK characters while the site is in English. */}
            <Link href={`/${other}${rest}`} onClick={syncAdminLocale} className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-3 py-3 text-xs font-semibold uppercase tracking-[0.18em] lg:py-2"><Globe size={14} />{other === "zh-TW" ? "ZH" : "EN"}</Link>
          </nav>
          <button className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-card p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
        {open && (
          <nav className={`${styles.panelIn} mt-2 rounded-2xl border border-line bg-card px-2 py-2 shadow-soft md:hidden`} aria-label="Mobile">
            {links.map((l) => (<Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block w-full rounded-lg px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em]">{l.label}</Link>))}
            <Link href={`/${other}${rest}`} onClick={syncAdminLocale} className="block w-full rounded-lg px-3 py-3 text-left font-medium text-accent">{other === "zh-TW" ? "Switch to Chinese" : "Switch to English"}</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
