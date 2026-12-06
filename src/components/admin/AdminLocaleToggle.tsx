"use client";
import type { Locale } from "@/lib/i18n";
import { ADMIN_LOCALE_COOKIE } from "@/lib/admin-dict";

// Admin locale switch: two ASCII buttons (EN / ZH — never CJK, so the
// toggle itself renders cleanly in English mode). Persists the choice in a
// plain cookie for a year and reloads so every server component re-renders.
export default function AdminLocaleToggle({ locale }: { locale: Locale }) {
  const setLocale = (next: Locale) => {
    document.cookie = `${ADMIN_LOCALE_COOKIE}=${next}; path=/; max-age=31536000`;
    window.location.reload();
  };
  return (
    <div className="inline-flex overflow-hidden rounded-full border border-line text-xs font-medium" role="group" aria-label="Admin language">
      {(["en", "zh-TW"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={locale === l ? "bg-accent px-2.5 py-1 text-onAccent" : "px-2.5 py-1 text-muted hover:text-ink"}
        >
          {l === "en" ? "EN" : "ZH"}
        </button>
      ))}
    </div>
  );
}
