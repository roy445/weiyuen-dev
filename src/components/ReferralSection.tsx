// Collaboration referral section — a public invitation, built ONLY from
// verified facts: Wei is a student independent developer, Full-Stack & AI
// Developer （全端網站開發・人工智慧整合）, public contact email
// r03259468@gmail.com, real skills. It asks visitors to recommend him to
// people who need a website or AI integration. No clients, stats,
// testimonials, experience years, or certifications are claimed here —
// there are none to claim. (Redesign v2: the pointing fox figure is gone;
// the section is a plain card with a small orange mark.)
import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import { getSetting } from "@/lib/public-data";

export default async function ReferralSection({ locale }: { locale: Locale; season?: string }) {
  const email = (await getSetting("contact_email")) ?? "r03259468@gmail.com";
  return (
    <section aria-label={t(locale, "referralTitle")} className="card lift mt-16 flex flex-col items-start gap-6 p-6 sm:p-8">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent font-display text-lg font-bold text-onAccent" aria-hidden>W.</span>
      <div className="min-w-0">
        <h2 className="text-2xl font-bold sm:text-3xl">{t(locale, "referralTitle")}</h2>
        <p className="mt-3 leading-relaxed text-muted">{t(locale, "referralIntro")}</p>
        <p className="mt-2 leading-relaxed">{t(locale, "referralInvite")}</p>
        <p className="mt-2 text-sm text-muted">{t(locale, "referralSkills")}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link href={`/${locale}/contact`} className="btn-primary">
            {t(locale, "referralCta")}
          </Link>
          <a href={`mailto:${email}`} className="btn-secondary break-all">
            {email}
          </a>
        </div>
      </div>
    </section>
  );
}
