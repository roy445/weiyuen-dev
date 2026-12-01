// Admin-only i18n — SERVER-ONLY module (imports next/headers).
// Only server components and route handlers may import this file.
// Client components must import the dictionary from ./admin-dict instead;
// importing this file from a client component breaks `next build`.
import type { Locale } from "@/lib/i18n";

export {
  ADMIN_LOCALE_COOKIE,
  adminDict,
  adminT,
  adminActivityLabel,
  adminLocaleFromRequest,
} from "./admin-dict";

// Server helper: the admin UI is Chinese-only (2026-12-01 decision), so
// this always returns "zh-TW". Kept as a function so server pages keep
// calling getAdminLocale() unchanged.
export function getAdminLocale(): Locale {
  return "zh-TW";
}
