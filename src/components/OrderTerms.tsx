// Order terms — the 5 final conditions Wei approved on 2026-11-30.
// Shared by the public order page (invited + locked views), the review
// step in OrderForm, and the admin order detail (via the order's locale).
// The two principles (pay after delivery; revisions with conditions) stay
// on top; the 5 numbered conditions follow. No prices or amounts anywhere.
import { t, type Locale, ORDER_TERM_KEYS } from "@/lib/i18n";

export default function OrderTerms({ locale }: { locale: Locale }) {
  return (
    <section className="card mt-6" aria-label={t(locale, "orderTermsTitle")}>
      <h2 className="font-display font-bold tracking-tight">{t(locale, "orderTermsTitle")}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted">
        <li>{t(locale, "orderTermsPay")}</li>
        <li>{t(locale, "orderTermsRevise")}</li>
      </ul>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
        {ORDER_TERM_KEYS.map((k) => (
          <li key={k}>{t(locale, k)}</li>
        ))}
      </ol>
    </section>
  );
}
