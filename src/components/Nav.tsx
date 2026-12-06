"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Globe } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { useClientReducedMotion } from "./anim/useClientReducedMotion";
import { useIsMobile } from "./anim/mobile/useIsMobile";
import { useHaptics } from "./anim/mobile/useHaptics";
import { MobileSheet } from "./anim/mobile/MobileSheet";
import styles from "./nav.module.css";

// Floating capsule nav (redesign v2): a translucent pill centred at the
// top of the viewport, plain bold Archivo "En.DEV" wordmark (brand rename
// 2026-12-06) with an orange "E." mark — no mascot. STICKY (not fixed) so the warming/promo banner
// above it is never covered, and it floats while scrolling. Links keep
// the 3px accent underline sweep (.nav-link). On phones the links collapse
// into a dropdown panel under the capsule; every tap target is >= 44px.
//
// Redesign v9, Part 1 (mobile): two changes, both mobile-only —
//  - Hide-on-scroll header (animation-handbook pattern, "best for
//    mobile pages"): scrolling down past 140px slides the capsule away,
//    scrolling up brings it back, so the nav never eats phone screen.
//    Disabled while the menu is open and under reduced motion.
//  - The mobile menu opens as a bottom sheet (MobileSheet) instead of
//    the dropdown panel, so it can be swiped away like an iOS sheet.
//    Narrow non-touch windows keep the v8 dropdown panel exactly.
export default function Nav({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const reduce = useClientReducedMotion();
  const isMobile = useIsMobile();
  const { trigger: haptic } = useHaptics();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Hide-on-scroll: mobile only, never while the menu is open, never
  // under reduced motion. The transform goes on the capsule (not the
  // header) so the fixed-position sheet rendered below stays viewport-
  // relative — a transformed ancestor would re-parent it.
  useEffect(() => {
    if (!isMobile || reduce || open) { setHidden(false); return; }
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 140 && y > lastY + 4) setHidden(true);
      else if (y < lastY - 4 || y <= 140) setHidden(false);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isMobile, reduce, open]);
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
  const toggleMenu = () => { if (isMobile) haptic("light"); setOpen(!open); };
  // The mobile links are identical in the sheet and in the dropdown
  // panel — same classes, same 44px targets, same labels.
  const mobileLinks = (
    <>
      {links.map((l) => (<Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block w-full rounded-lg px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em]">{l.label}</Link>))}
      <Link href={`/${other}${rest}`} onClick={syncAdminLocale} className="block w-full rounded-lg px-3 py-3 text-left font-medium text-accent">{other === "zh-TW" ? "Switch to Chinese" : "Switch to English"}</Link>
    </>
  );
  return (
    <header className="sticky top-3 z-40 sm:top-4">
      <div className="mx-auto max-w-site px-4 sm:px-6">
        <div className={`${styles.enter} ${isMobile ? styles.hideable : ""} ${hidden ? styles.navHidden : ""} flex items-center justify-between gap-3 rounded-full border px-3 py-2 backdrop-blur transition-all duration-300 ${scrolled ? "border-line bg-paper/95 shadow-soft" : "border-line/70 bg-paper/80"}`}>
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
          <button className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-card p-2 md:hidden" onClick={toggleMenu} aria-label="Menu" aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
        {open && !isMobile && (
          <nav className={`${styles.panelIn} mt-2 rounded-2xl border border-line bg-card px-2 py-2 shadow-soft md:hidden`} aria-label="Mobile">
            {mobileLinks}
          </nav>
        )}
        {/* Mobile menu as a bottom sheet (v9): swipable away, same links.
            Rendered unconditionally so AnimatePresence can play the exit
            when it closes; the sheet itself renders nothing while closed. */}
        <MobileSheet
          open={open && isMobile}
          onClose={() => setOpen(false)}
          title={locale === "en" ? "Menu" : "選單"}
          closeLabel={locale === "en" ? "Close menu" : "關閉選單"}
        >
          <nav aria-label="Mobile">{mobileLinks}</nav>
        </MobileSheet>
      </div>
    </header>
  );
}
