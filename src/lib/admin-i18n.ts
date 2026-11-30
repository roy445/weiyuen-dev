// Admin-only i18n — SERVER-ONLY module (imports next/headers).
// Only server components and route handlers may import this file.
// Client components must import the dictionary from ./admin-dict instead;
// importing this file from a client component breaks `next build`.
import { cookies } from "next/headers";
import type { Locale } from "@/lib/i18n";

export {
  ADMIN_LOCALE_COOKIE,
  adminDict,
  adminT,
  adminActivityLabel,
  adminLocaleFromRequest,
} from "./admin-dict";

// Server helper: "en" only when the admin-locale cookie is exactly "en",
// otherwise "zh-TW".
export function getAdminLocale(): Locale {
  try {
    return cookies().get("admin-locale")?.value === "en" ? "en" : "zh-TW";
  } catch {
    return "zh-TW";
  }
}
