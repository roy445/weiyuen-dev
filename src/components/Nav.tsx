"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Globe } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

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
    { href: `/${locale}`, label: t(locale, "home") },
    { href: `/${locale}/about`, label: t(locale, "about") },
    { href: `/${locale}/projects`, label: t(locale, "projects") },
    { href: `/${locale}/skills`, label: t(locale, "skills") },
    { href: `/${locale}/services`, label: t(locale, "services") },
    { href: `/${locale}/contact`, label: t(locale, "contact") },
  ];
  const other: Locale = locale === "zh-TW" ? "en" : "zh-TW";
  // Keep the admin locale in sync with the public language switcher: the
  // admin UI reads the same cookie (see src/lib/admin-i18n.ts), so going
  // from /en to /admin keeps the admin in English too.
  const syncAdminLocale = () => { try { document.cookie = `admin-locale=${other}; path=/; max-age=31536000`; } catch { /* cookies unavailable */ } };
  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur transition-all duration-300 ${scrolled ? "border-line bg-paper/95 shadow-soft" : "border-transparent bg-paper/80"}`}>
      <div className="mx-auto flex h-16 max-w-site items-center justify-between px-4 sm:px-6">
        <Link href={`/${locale}`} className="text-base font-bold tracking-tight transition hover:opacity-80">WEIYUEN<span className="text-accent">.DEV</span></Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main">
          {links.map((l) => (<Link key={l.href} href={l.href} className="group relative text-sm text-muted transition hover:text-ink">{l.label}<span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all duration-300 group-hover:w-full" /></Link>))}
          {/* Language labels are ASCII-only (EN / ZH) so the switcher never
              shows CJK characters while the site is in English. */}
          <Link href={`/${other}${rest}`} onClick={syncAdminLocale} className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-2.5 py-1.5 text-xs font-medium"><Globe size={14} />{other === "zh-TW" ? "ZH" : "EN"}</Link>
        </nav>
        <button className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-card p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
      {open && (
        <nav className="border-t border-line bg-card px-4 py-3 md:hidden" aria-label="Mobile">
          <div className="flex flex-col gap-1">
            {links.map((l) => (<Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-full px-2 py-3 text-sm hover:bg-sunny-soft">{l.label}</Link>))}
            <Link href={`/${other}${rest}`} onClick={syncAdminLocale} className="rounded-full px-2 py-3 text-sm font-medium text-accent">{other === "zh-TW" ? "Switch to Chinese" : "Switch to English"}</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
