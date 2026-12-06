import Link from "next/link";
import { Mail, GitBranch } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

// Footer (redesign v2): dark minimal, font-display brand row with the
// orange "W." mark — no mascot, no extra bottom padding (the pet is gone).
export default function Footer({ locale, githubUrl, email }: { locale: Locale; githubUrl?: string | null; email?: string | null }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-site flex-col gap-4 px-4 py-8 text-sm text-muted sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="flex items-center gap-2 font-hand text-2xl font-bold leading-none text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-display text-base font-bold text-onAccent" aria-hidden>W.</span>
            WEIYUEN.DEV
          </p>
          <p className="mt-1">{t(locale, "footerNote")} — {t(locale, "tagline")}</p>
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
