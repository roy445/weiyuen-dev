import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Nav from "@/components/Nav";
import FestivalDecorations from "@/components/FestivalDecorations";
import Footer from "@/components/Footer";
import BackToTop from "@/components/BackToTop";
import PromoBanner from "@/components/PromoBanner";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { PageFade, ScrollProgress } from "@/components/motion";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getSetting, getSiteStatus, getEffectiveTheme, getPromo } from "@/lib/public-data";

export const dynamic = "force-dynamic";

// Per-locale SEO: the English site carries English title/description (and
// vice versa) so crawlers and link previews never show the other language.
export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  return { title: t(locale, "seoTitle"), description: t(locale, "seoDescription") };
}

// Site-status enforcement (Admin → Settings → 網站狀態).
// - warming: slim banner on top of every public page; site otherwise normal.
// - maintenance / offline: public routes show a notice page instead of content,
//   with the owner's custom message (if set) and the public contact email.
// - /admin, /admin/login, /api/*, /sitemap.xml and /robots.txt are NOT covered
//   by this layout, so a status change can never lock the admin out.
// - Status is read from site_settings (60s in-memory cache); if the DB is
//   unreachable the site falls back to "online" instead of erroring.
export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale: Locale = params.locale;
  const [githubUrl, email, site, themeInfo, promo] = await Promise.all([
    getSetting("github_url"), getSetting("contact_email"), getSiteStatus(), getEffectiveTheme(), getPromo(),
  ]);
  const { theme } = themeInfo;
  const customMessage = locale === "zh-TW" ? site.messageZh : site.messageEn;

  if (site.status === "maintenance" || site.status === "offline") {
    const title = site.status === "maintenance" ? t(locale, "maintenanceTitle") : t(locale, "offlineTitle");
    const fallback = site.status === "maintenance" ? t(locale, "maintenanceDefault") : t(locale, "offlineDefault");
    return (
      <div className="mx-auto flex min-h-screen max-w-site flex-col items-center justify-center px-4 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">WEIYUEN.DEV</p>
        <span className="mt-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-accent font-display text-3xl font-bold text-onAccent" aria-hidden>W.</span>
        <div className="mt-4 flex items-center gap-3">
          <span className={`h-2.5 w-2.5 rounded-full ${site.status === "maintenance" ? "bg-warn" : "bg-accent"}`} />
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        </div>
        <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{customMessage || fallback}</p>
        {email ? <a href={`mailto:${email}`} className="mt-6 break-all text-sm font-medium text-accent hover:underline">{email}</a> : null}
        <p className="mt-8 text-xs text-muted">{t(locale, "backLater")}</p>
      </div>
    );
  }

  return (
    <>
      <AnalyticsTracker />
      <ScrollProgress />
      {site.status === "warming" ? (
        <div className="border-b border-line bg-warn-soft px-4 py-2 text-center text-xs font-medium text-warn sm:text-sm" role="status">
          <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-warn align-middle" />
          {customMessage || t(locale, "warmingBanner")}
        </div>
      ) : null}
      <PromoBanner promo={promo} theme={theme} locale={locale} />
      <Nav locale={locale} />
      {/* Festival decorations (snow + string lights / Halloween moon + bats
          + pumpkins): visual only, driven by the resolved theme. Rendered
          after Nav so the top light garland (z-41) sits above the floating
          capsule nav (z-40). */}
      <FestivalDecorations theme={theme} />
      <main className="min-h-[70vh]"><PageFade>{children}</PageFade></main>
      <Footer locale={locale} githubUrl={githubUrl} email={email} />
      <BackToTop locale={locale} />
    </>
  );
}
