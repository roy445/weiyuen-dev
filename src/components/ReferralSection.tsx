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

export default async function ReferralSection({ locale }: { locale: Locale }) {
  const email = (await getSetting("contact_email")) ?? "r03259468@gmail.com";
  return (
    <section aria-label={t(locale, "referralTitle")} className="card lift relative mt-16 flex flex-col items-start gap-6 overflow-hidden p-6 sm:p-8">
      <span aria-hidden className="watermark pointer-events-none absolute -top-3 left-4 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">Recommend</span>
      <span className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-accent font-display text-lg font-bold text-onAccent" aria-hidden>E.</span>
      <div className="relative min-w-0">
        <h2 className="font-display text-3xl font-extrabold sm:text-4xl">{t(locale, "referralTitle")}</h2>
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
