import Link from "next/link";
import { Mail, GitBranch } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Mascot from "@/components/Mascot";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import type { ThemeId } from "@/lib/theme";
// Footer (DEMO preview style): transparent background, font-display brand
// row with a 36px 阿狐, icon links for email/GitHub, privacy + admin
// links, no copyright line. Extra bottom padding on phones so the last
// footer line is never hidden under the fixed 阿狐 pet (bottom-right).
export default function Footer({ locale, githubUrl, email, season = "cute" }: { locale: Locale; githubUrl?: string | null; email?: string | null; season?: ThemeId }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-site flex-col gap-4 px-4 pb-60 pt-8 text-sm text-muted sm:px-6 sm:pb-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="flex items-center gap-2 font-display font-semibold text-ink">
            <Mascot variant="happy" season={season} size={36} locale={locale} interactive={false} className="h-9 w-9" />
            WEIYUEN.DEV
          </p>
          <p className="mt-1">{t(locale, "footerNote")} — {t(locale, "tagline")}</p>
          <p className="mt-1">{locale === "zh-TW" ? `${MASCOT_NAME}陪你一起把想法變成產品！` : `${MASCOT_NAME_EN} turns ideas into real products with you!`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {email ? (
            <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center gap-1.5 px-1 hover:text-ink lg:min-h-0 lg:px-0">
              <Mail size={15} /> {email}
            </a>
          ) : null}
          {githubUrl ? (
            <a href={githubUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 px-1 hover:text-ink lg:min-h-0 lg:px-0">
              <GitBranch size={15} /> GitHub
            </a>
          ) : null}
          <Link href={`/${locale}/privacy`} className="inline-flex min-h-11 items-center px-1 hover:text-ink lg:min-h-0 lg:px-0">{t(locale, "privacy")}</Link>
          <Link href="/admin" className="inline-flex min-h-11 items-center px-1 hover:text-ink lg:min-h-0 lg:px-0">{t(locale, "adminLink")}</Link>
        </div>
      </div>
    </footer>
  );
}
