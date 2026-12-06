import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getOrderByToken } from "@/lib/public-data";
import { isOrderExpired } from "@/lib/orders";
import OrderForm from "@/components/OrderForm";
import OrderTerms from "@/components/OrderTerms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  if (!isLocale(params.locale)) return {};
  const locale = params.locale as Locale;
  return { title: `${t(locale, "orderTitle")} — WEIYUEN.DEV`, description: t(locale, "orderIntro"), robots: { index: false, follow: false } };
}

const STATUS_KEY: Record<string, string> = {
  invited: "orderStatusInvited",
  submitted: "orderStatusSubmitted",
  in_progress: "orderStatusInProgress",
  delivered: "orderStatusDelivered",
  completed: "orderStatusCompleted",
};

const TYPE_KEY: Record<string, string> = {
  website: "orderTypeWebsite",
  ai: "orderTypeAi",
  other: "orderTypeOther",
};

function Notice({ locale, title, text }: { locale: Locale; title: string; text: string }) {
  return (
    <div className="card mt-6 flex flex-col items-center gap-2 py-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-warn-soft text-warn" aria-hidden><AlertCircle size={28} /></span>
      <p className="text-lg font-bold">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-muted">{text}</p>
      <Link href={`/${locale}/contact`} className="btn-primary mt-2">{t(locale, "contactMe")}</Link>
    </div>
  );
}

export default async function OrderPage({ params }: { params: { locale: string; token: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale: Locale = params.locale;
  const token = decodeURIComponent(params.token ?? "");
  const order = await getOrderByToken(token);

  // Invalid token → the same generic not-found as every other failure:
  // nothing about any order is ever revealed here (no enumeration).
  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{t(locale, "orderTitle")}</h1>
        <Notice locale={locale} title={t(locale, "orderNotFound")} text={t(locale, "orderNotFoundText")} />
      </div>
    );
  }

  if (isOrderExpired(order)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{t(locale, "orderTitle")}</h1>
        <Notice locale={locale} title={t(locale, "orderExpired")} text={t(locale, "orderExpiredText")} />
      </div>
    );
  }

  if (order.status === "invited") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{t(locale, "orderTitle")}</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t(locale, "orderIntro")}</p>
        </div>
        <OrderForm locale={locale} token={token} />
        <OrderTerms locale={locale} />
      </div>
    );
  }

  // Submitted and later: locked, read-only view. The client sees their own
  // submitted details plus Wei's start / estimated dates when set. All
  // values render as React text (escaped); internal notes are never shown.
  const rows: [string, string][] = [
    [t(locale, "name"), order.clientName],
    [t(locale, "email"), order.clientEmail],
    [t(locale, "orderProjectType"), t(locale, TYPE_KEY[order.projectType] ?? "orderTypeOther")],
    [t(locale, "orderProjectTitle"), order.projectTitle || "—"],
    [t(locale, "orderDescription"), order.description || "—"],
    [t(locale, "orderRequirements"), order.requirements || "—"],
    [t(locale, "orderReferenceLinks"), order.referenceLinks || "—"],
    [t(locale, "orderDesiredDate"), order.desiredDate || t(locale, "orderNotSet")],
  ];
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok" aria-hidden><CheckCircle2 size={26} /></span>
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{t(locale, "orderTitle")}</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted">{t(locale, "orderLocked")}</p>
          <p className="mt-1 text-sm text-muted">{t(locale, "orderLockedText")}</p>
        </div>
      </div>
      <div className="card mt-6">
        <dl className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-sunny-soft px-3 py-1 text-xs font-bold">{t(locale, STATUS_KEY[order.status] ?? "orderStatusSubmitted")}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-xs font-semibold text-muted">{t(locale, "orderStartDate")}</dt><dd className="mt-1 text-sm font-medium">{order.startDate || t(locale, "orderNotSet")}</dd></div>
            <div><dt className="text-xs font-semibold text-muted">{t(locale, "orderEstimatedDate")}</dt><dd className="mt-1 text-sm font-medium">{order.estimatedDate || t(locale, "orderNotSet")}</dd></div>
          </div>
          {rows.map(([k, v]) => (
            <div key={k} className="border-t border-line pt-3">
              <dt className="text-xs font-semibold text-muted">{k}</dt>
              <dd className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <OrderTerms locale={locale} />
      <p className="mt-6 text-center text-xs text-muted">WEIYUEN.DEV</p>
    </div>
  );
}
