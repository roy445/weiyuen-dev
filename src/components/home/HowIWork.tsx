// (Redesign v8: the four steps are a motion-primitives SpringAccordion
// — sequential disclosure fits a 4-step flow; the order-terms card below
// stays fully visible and verbatim.)
"use client";
import { t, ORDER_TERM_KEYS, type Locale } from "@/lib/i18n";
import { SpringAccordion } from "@/components/anim/motion-primitives/SpringAccordion";

// "How I work" (redesign v6): the real collaboration flow, grounded in
// the approved order terms — the same 5 conditions Wei approved on
// 2026-11-30 that the order page shows (single source of truth:
// ORDER_TERM_KEYS in src/lib/i18n.ts, rendered here verbatim, never
// reworded). The four steps restate those terms as a flow: tell me the
// idea → I plan and build it end to end → delivered, payment only after
// delivery → free in-scope revisions within 7 days, up to 2 rounds.
// No prices anywhere — there are none in the terms.
export default function HowIWork({ locale }: { locale: Locale }) {
  const steps = [
    { n: "01", title: t(locale, "howStep1Title"), desc: t(locale, "howStep1Desc") },
    { n: "02", title: t(locale, "howStep2Title"), desc: t(locale, "howStep2Desc") },
    { n: "03", title: t(locale, "howStep3Title"), desc: t(locale, "howStep3Desc") },
    { n: "04", title: t(locale, "howStep4Title"), desc: t(locale, "howStep4Desc") },
  ];
  return (
    <section className="border-y border-line bg-surface">
      <div className="mx-auto max-w-site px-4 py-12 sm:px-6 sm:py-16">
        <div className="relative">
          <span aria-hidden className="watermark pointer-events-none absolute -top-4 left-0 select-none whitespace-nowrap font-display text-6xl font-black uppercase leading-none sm:text-7xl">Process</span>
          <h2 className="relative font-display text-3xl font-extrabold sm:text-4xl">{t(locale, "howTitle")}</h2>
          <p className="relative mt-3 max-w-2xl leading-relaxed text-muted">{t(locale, "howIntro")}</p>
        </div>
        <SpringAccordion
          defaultOpenId="01"
          items={steps.map((s) => ({ id: s.n, title: `${s.n} — ${s.title}`, content: s.desc }))}
        />
        <div className="mt-10 rounded-2xl border border-line bg-card p-6 sm:p-8">
          <h3 className="font-display text-lg font-bold">{t(locale, "orderTermsTitle")}</h3>
          <ul className="mt-4 space-y-2.5">
            {ORDER_TERM_KEYS.map((key) => (
              <li key={key} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{t(locale, key)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
