// Promo / announcement banner — admin-manageable (Admin → Settings →
// 優惠公告）, bilingual, dismissible by visitors. The message and label are
// plain text set by Wei; they NEVER contain a price or amount — the admin
// UI says so and there is no price field anywhere. The banner only shows
// when it is enabled, has a message, and (if it is tied to a theme) that
// theme is the one currently active. Dismissal lasts for this page visit
// only (session state, no tracking).
"use client";
import { useState } from "react";
import type { PromoInfo } from "@/lib/public-data";
import type { ThemeId } from "@/lib/theme";
import type { Locale } from "@/lib/i18n";

export default function PromoBanner({ promo, theme, locale }: { promo: PromoInfo; theme: ThemeId; locale: Locale }) {
  const [dismissed, setDismissed] = useState(false);
  const message = locale === "zh-TW" ? promo.messageZh : promo.messageEn;
  const label = locale === "zh-TW" ? promo.labelZh : promo.labelEn;
  if (dismissed || !promo.enabled || !message.trim()) return null;
  if (promo.theme && promo.theme !== theme) return null;
  return (
    <div className="banner-in border-b-2 border-line bg-sunny-soft" role="region" aria-label={locale === "zh-TW" ? "優惠公告" : "Announcement"}>
      <div className="mx-auto flex max-w-site items-center justify-center gap-3 px-4 py-2.5 text-sm">
        {label.trim() ? (
          <span className="shrink-0 rounded-full bg-honey px-3 py-0.5 text-xs font-bold" style={{ color: "rgb(var(--on-honey))" }}>
            {label}
          </span>
        ) : null}
        <p className="min-w-0 font-medium">{message}</p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={locale === "zh-TW" ? "關閉公告" : "Dismiss announcement"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg font-bold leading-none transition hover:bg-butter-soft"
        >
          ×
        </button>
      </div>
    </div>
  );
}
