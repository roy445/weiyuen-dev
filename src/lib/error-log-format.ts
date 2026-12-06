// Admin error-log catalog + formatting — PURE, client-safe: no DB, no
// next/headers, so "use client" components (the /admin/logs viewer) can
// import this freely. Server-side writing lives in ./error-log.ts.
export const MAX_ERROR_LOGS = 500;

/** Bilingual code catalog (admin UI is Chinese-first; en kept for the dict). */
export const ERROR_CODE_CATALOG: Record<string, { zh: string; en: string }> = {
  E_ORIGIN_403: { zh: "來源不符，已阻擋", en: "Origin mismatch — request blocked" },
  E_AUTH_401: { zh: "未登入或工作階段已過期", en: "Not signed in or session expired" },
  E_VALIDATION_400: { zh: "送出的資料不正確", en: "Submitted data is invalid" },
  E_DB_500: { zh: "資料庫寫入失敗", en: "Database write failed" },
  E_NETWORK: { zh: "連不到伺服器", en: "Could not reach the server" },
  E_CLIENT_SAVE: { zh: "儲存要求失敗", en: "Save request failed" },
  E_EMAIL: { zh: "寄信失敗", en: "Email delivery failed" },
};

export function isKnownErrorCode(code: string): code is keyof typeof ERROR_CODE_CATALOG {
  return code in ERROR_CODE_CATALOG;
}

/** Badge colour group for the code (red = blocked/server failure,
 * amber = auth/validation, slate = client/network). */
export function errorCodeTone(code: string): "red" | "amber" | "slate" {
  if (code === "E_ORIGIN_403" || code === "E_DB_500") return "red";
  if (code === "E_AUTH_401" || code === "E_VALIDATION_400") return "amber";
  return "slate";
}

export type ErrorLogDetail = {
  route?: string;
  key?: string;
  status?: number;
  /** Whether the request carried an Origin header ("present" / "absent"). */
  origin?: "present" | "absent";
  [k: string]: unknown;
};

export type ErrorLogRow = {
  id: string;
  code: string;
  message: string;
  detail: string | null;
  adminId: string | null;
  createdAt: Date | string | null;
};

/** "2026-12-01 22:19:45" in Asia/Taipei (the owner's timezone). */
export function formatTaipei(d: Date | string | null): string {
  if (!d) return "";
  const dt = typeof d === "string" ? new Date(d) : d;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(dt);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
}

/** Parse a stored detail JSON string; {} when absent/unparseable. */
export function parseErrorDetail(raw: string | null): ErrorLogDetail {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    return typeof v === "object" && v !== null ? (v as ErrorLogDetail) : {};
  } catch {
    return {};
  }
}

/**
 * One copyable line per log row, e.g.
 * [2026-12-01 22:19:45] E_ORIGIN_403 — 來源不符，已阻擋儲存（/api/admin/settings，key=site_status，HTTP 403）
 * The detail parenthetical only includes the parts that exist.
 */
export function formatErrorLogLine(row: { code: string; message: string; detail: string | null; createdAt: Date | string | null }): string {
  const detail = parseErrorDetail(row.detail);
  const parts: string[] = [];
  if (typeof detail.route === "string" && detail.route) parts.push(detail.route);
  if (typeof detail.key === "string" && detail.key) parts.push(`key=${detail.key}`);
  if (typeof detail.status === "number") parts.push(`HTTP ${detail.status}`);
  const suffix = parts.length > 0 ? `（${parts.join("，")}）` : "";
  return `[${formatTaipei(row.createdAt)}] ${row.code} — ${row.message}${suffix}`;
}
