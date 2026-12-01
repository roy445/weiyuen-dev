import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Mascot from "@/components/Mascot";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import type { ThemeId } from "@/lib/theme";
export default function Footer({ locale, githubUrl, email, season = "cute" }: { locale: Locale; githubUrl?: string | null; email?: string | null; season?: ThemeId }) {
  return (
    <footer className="border-t border-line bg-card">
      {/* Extra bottom padding on phones so the last footer line is never
          hidden under the collapsed 阿狐 peeking button (bottom-right). */}
      <div className="mx-auto max-w-site px-4 pb-28 pt-10 sm:px-6 sm:pb-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <Mascot variant="happy" season={season} size={64} className="shrink-0" locale={locale} />
            <div>
              <p className="font-bold">WEIYUEN<span className="text-accent">.DEV</span></p>
              <p className="mt-1 text-sm text-muted">{t(locale, "footerNote")} — {t(locale, "tagline")}</p>
              <p className="mt-1 text-xs text-muted">{locale === "zh-TW" ? `${MASCOT_NAME}陪你一起把想法變成產品！` : `${MASCOT_NAME_EN} turns ideas into real products with you!`}</p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted" aria-label="Footer">
            <Link href={`/${locale}/projects`} className="inline-flex min-h-11 items-center hover:text-ink">{t(locale, "projects")}</Link>
            <Link href={`/${locale}/about`} className="inline-flex min-h-11 items-center hover:text-ink">{t(locale, "about")}</Link>
            <Link href={`/${locale}/contact`} className="inline-flex min-h-11 items-center hover:text-ink">{t(locale, "contact")}</Link>
            <Link href={`/${locale}/privacy`} className="inline-flex min-h-11 items-center hover:text-ink">{t(locale, "privacy")}</Link>
            {githubUrl ? <a href={githubUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">GitHub</a> : null}
            {email ? <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center break-all hover:text-ink">{email}</a> : null}
          </nav>
        </div>
        <p className="mt-8 text-xs text-muted">© {new Date().getFullYear()} WEIYUEN.DEV. All rights reserved.</p>
      </div>
    </footer>
  );
}
