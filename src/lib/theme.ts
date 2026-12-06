// Site themes (WEIYUEN.DEV) — pure logic, no DB, no "use client".
//
// Themes: cute (default dark premium with warm orange accent — the
// "cute" id is kept for compatibility; its label is now Dark Orange),
// christmas, halloween, premium (professional, square buttons/cards),
// gold / red / green (manual-only colour themes, 2026-12-05 — never in
// DEFAULT_SCHEDULES and never offered as schedule themes). Redesign v2
// (2026-12-06): every theme is a dark base with a different accent
// variation (see globals.css); the resolution logic below is unchanged.
// Resolution order (manual override always wins):
//   1. manual override from site_settings `site_theme` (null/empty = auto)
//   2. first enabled schedule in `theme_schedules` whose range contains today
//   3. built-in festive defaults (Halloween Oct 1–31, Christmas Dec 1–26)
//   4. cute
// Schedules: { theme, start, end, enabled }. start/end are "YYYY-MM-DD"
// (one-off) or "MM-DD" (recurring every year — used by the festive
// defaults). Ranges are inclusive on both ends. Dates are evaluated in
// Asia/Taipei, the owner's timezone.

export type ThemeId = "cute" | "spring-festival" | "lantern" | "dragon-boat" | "mid-autumn" | "christmas" | "halloween" | "premium" | "gold" | "red" | "green";

export const THEMES: ThemeId[] = ["cute", "spring-festival", "lantern", "dragon-boat", "mid-autumn", "christmas", "halloween", "premium", "gold", "red", "green"];

export function isTheme(v: unknown): v is ThemeId {
  return typeof v === "string" && (THEMES as string[]).includes(v);
}

export const THEME_META: Record<ThemeId, { zh: string; en: string }> = {
  cute: { zh: "深色橘", en: "Dark Orange" },
  "spring-festival": { zh: "春節", en: "Lunar New Year" },
  lantern: { zh: "元宵節", en: "Lantern Festival" },
  "dragon-boat": { zh: "端午節", en: "Dragon Boat Festival" },
  "mid-autumn": { zh: "中秋節", en: "Mid-Autumn Festival" },
  christmas: { zh: "聖誕節", en: "Christmas" },
  halloween: { zh: "萬聖節", en: "Halloween" },
  premium: { zh: "高級專業", en: "Premium Professional" },
  gold: { zh: "金色", en: "Gold" },
  red: { zh: "紅色", en: "Red" },
  green: { zh: "綠色", en: "Green" },
};

export type ThemeSchedule = { theme: ThemeId; start: string; end: string; enabled: boolean };

// Built-in festive defaults (used when no admin schedules are configured).
export const DEFAULT_SCHEDULES: ThemeSchedule[] = [
  { theme: "spring-festival", start: "01-20", end: "02-20", enabled: true },
  { theme: "lantern", start: "02-21", end: "03-15", enabled: true },
  { theme: "dragon-boat", start: "05-20", end: "06-30", enabled: true },
  { theme: "mid-autumn", start: "09-01", end: "09-30", enabled: true },
  { theme: "halloween", start: "10-01", end: "10-31", enabled: true },
  { theme: "christmas", start: "12-01", end: "12-26", enabled: true },
];

const FULL_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAY = /^(\d{2})-(\d{2})$/;

function parseBound(s: string): { y: number | null; md: string } | null {
  const full = FULL_DATE.exec(s);
  if (full) {
    const m = Number(full[2]);
    const d = Number(full[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    return { y: Number(full[1]), md: `${full[2]}-${full[3]}` };
  }
  const md = MONTH_DAY.exec(s);
  if (md) {
    const m = Number(md[1]);
    const d = Number(md[2]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    return { y: null, md: `${md[1]}-${md[2]}` };
  }
  return null;
}

function inRange(todayYmd: string, start: string, end: string): boolean {
  const s = parseBound(start);
  const e = parseBound(end);
  if (!s || !e) return false;
  // Full dates compare directly (ISO strings sort chronologically).
  if (s.y !== null && e.y !== null) return todayYmd >= start && todayYmd <= end;
  // Month-day bounds recur yearly; compare month-day, wrapping over New Year.
  const todayMd = todayYmd.slice(5);
  if (s.md <= e.md) return todayMd >= s.md && todayMd <= e.md;
  return todayMd >= s.md || todayMd <= e.md;
}

/** Parse the `theme_schedules` setting value (JSON). Invalid entries are dropped. */
export function parseSchedules(raw: string | null | undefined): ThemeSchedule[] {
  if (!raw) return [];
  try {
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((x): x is ThemeSchedule => {
        if (typeof x !== "object" || x === null) return false;
        const o = x as Record<string, unknown>;
        return isTheme(o.theme) && typeof o.start === "string" && typeof o.end === "string" && parseBound(o.start) !== null && parseBound(o.end) !== null;
      })
      .map((x) => ({ theme: x.theme, start: x.start, end: x.end, enabled: x.enabled !== false }))
      .slice(0, 20);
  } catch {
    return [];
  }
}

/**
 * Strict check for the `theme_schedules` setting value: every entry must
 * survive parseSchedules (nothing silently dropped). In particular an empty
 * start/end bound fails here — the old server check only required the
 * bounds to be strings, so a row with empty dates passed validation but
 * parseSchedules dropped it on read and the row silently vanished from
 * the admin UI. The admin UI must require both dates too (see
 * ThemeScheduleControl in src/components/admin/AdminForms.tsx).
 */
export function isValidSchedulesJson(raw: string): boolean {
  try {
    const arr: unknown = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length > 20) return false;
    return parseSchedules(raw).length === arr.length;
  } catch {
    return false;
  }
}

/** Today in Asia/Taipei as "YYYY-MM-DD" (the owner's timezone). */
export function todayTaipei(d = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  return parts; // en-CA yields YYYY-MM-DD
}

export function resolveTheme(manual: string | null | undefined, schedules: ThemeSchedule[], todayYmd?: string): ThemeId {
  if (isTheme(manual)) return manual;
  const today = todayYmd ?? todayTaipei();
  const list = schedules.length > 0 ? schedules : DEFAULT_SCHEDULES;
  for (const s of list) {
    if (!s.enabled) continue;
    if (inRange(today, s.start, s.end)) return s.theme;
  }
  return "cute";
}
