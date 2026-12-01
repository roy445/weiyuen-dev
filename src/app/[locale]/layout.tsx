import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Nav from "@/components/Nav";
import FestivalCodeLayer from "@/components/FestivalCodeLayer";
import FestivalDecorations from "@/components/FestivalDecorations";
import Footer from "@/components/Footer";
import Mascot from "@/components/Mascot";
import PetWidget from "@/components/PetWidget";
import PromoBanner from "@/components/PromoBanner";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { PageFade } from "@/components/motion";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getSetting, getSiteStatus, getVisibleProjects, getEffectiveTheme, getPromo } from "@/lib/public-data";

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
  const [githubUrl, email, site, visibleProjects, themeInfo, promo] = await Promise.all([
    getSetting("github_url"), getSetting("contact_email"), getSiteStatus(), getVisibleProjects(locale), getEffectiveTheme(), getPromo(),
  ]);
  const { theme } = themeInfo;
  const customMessage = locale === "zh-TW" ? site.messageZh : site.messageEn;

  if (site.status === "maintenance" || site.status === "offline") {
    const title = site.status === "maintenance" ? t(locale, "maintenanceTitle") : t(locale, "offlineTitle");
    const fallback = site.status === "maintenance" ? t(locale, "maintenanceDefault") : t(locale, "offlineDefault");
    return (
      <div className="mx-auto flex min-h-screen max-w-site flex-col items-center justify-center px-4 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">WEIYUEN.DEV</p>
        <Mascot variant="sleeping" season={theme} size={128} className="mt-6" locale={locale} />
        <div className="mt-4 flex items-center gap-3">
          <span className={`h-2.5 w-2.5 rounded-full ${site.status === "maintenance" ? "bg-butter" : "bg-[#F97316]"}`} />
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
      {site.status === "warming" ? (
        <div className="border-b border-butter bg-butter-soft px-4 py-2 text-center text-xs font-medium text-ink sm:text-sm" role="status">
          <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-butter align-middle" />
          {customMessage || t(locale, "warmingBanner")}
        </div>
      ) : null}
      {/* Announcement strip + timed mystery-code easter egg. The code chip
          is a sibling of PromoBanner (not inside it): it pops out just
          below the banner strip, centred, without touching the banner's
          message, label or dismiss button and without shifting layout.
          When the banner is dismissed or unconfigured the wrapper
          collapses and the chip still pops out at the same top strip
          on its own. Festive themes only — other themes render nothing. */}
      <div className="relative">
        <PromoBanner promo={promo} theme={theme} locale={locale} />
        {(theme === "christmas" || theme === "halloween") && <FestivalCodeLayer theme={theme} />}
      </div>
      <Nav locale={locale} />
      {/* Festival decorations (Christmas trees + snow + string lights /
          Halloween moon + bats + pumpkins): visual only, driven by the
          resolved theme. Rendered after Nav so the top light garland
          (z-41) sits above the sticky nav (z-40) and below the pet (z-50). */}
      <FestivalDecorations theme={theme} />
      <main className="min-h-[70vh]"><PageFade>{children}</PageFade></main>
      <Footer locale={locale} githubUrl={githubUrl} email={email} season={theme} />
      {/* 阿狐 bottom-right pet: introduces Wei and recommends real site
          sections / visible projects. Only real, published projects are
          passed in — drafts (e.g. FLUXKIT) are never recommended. The pet
          dresses up with the current theme (Santa hat / witch hat / bow tie). */}
      <PetWidget locale={locale} season={theme} projects={visibleProjects.map((p) => ({ slug: p.slug, title: p.title }))} />
    </>
  );
}
