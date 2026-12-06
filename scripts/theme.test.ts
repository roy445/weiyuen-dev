// Theme-system REMOVAL checks (redesign v3, step 1, 2026-12-06).
// Run: npx tsx scripts/theme.test.ts
//
// The whole theme system was deleted: src/lib/theme.ts is a stub that
// exports nothing; there is no data-theme attribute, no theme resolution,
// no admin theme switcher or auto-schedule, no [data-theme] CSS blocks,
// no festival decorations, and no site_theme / theme_schedules /
// promo_theme setting keys. The site renders the single dark premium
// design (#0E0E11 + orange #FF9F1C) always. This suite asserts the
// removal holds — the old theme.test.ts assertions (resolveTheme,
// parseSchedules, THEME_META, festive defaults) are gone because the
// behaviour they covered no longer exists.
import { readFileSync, readdirSync } from "fs";
import { join } from "path";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected?: unknown) {
  const ok = expected === undefined ? actual === true : actual === expected;
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}
const srcFiles = walk("src");
const readAll = (files: string[]) => files.map((f) => readFileSync(f, "utf8"));

// 1. src/lib/theme.ts is a stub: no exports, no theme ids, no resolution.
const themeLib = readFileSync("src/lib/theme.ts", "utf8");
check("theme.ts: no exports", !/^\s*export /m.test(themeLib));
check("theme.ts: no resolveTheme", !themeLib.includes("resolveTheme"));
check("theme.ts: no THEME_IDS / THEMES", !themeLib.includes("THEME_IDS") && !themeLib.includes("THEMES"));
check("theme.ts: no isTheme", !themeLib.includes("isTheme"));
check("theme.ts: no DEFAULT_SCHEDULES", !themeLib.includes("DEFAULT_SCHEDULES"));
check("theme.ts: documents the removal", themeLib.includes("REMOVED"));

// 2. No theme resolution or data-theme anywhere in src.
const srcText = readAll(srcFiles);
check("src: no getEffectiveTheme", !srcText.some((t) => t.includes("getEffectiveTheme")));
check("src: no data-theme attribute", !srcText.some((t) => t.includes("data-theme=")));
check("src: no resolveTheme / parseSchedules / isValidSchedulesJson", !srcText.some((t) => t.includes("resolveTheme") || t.includes("parseSchedules") || t.includes("isValidSchedulesJson")));
check("src: no ThemeId import", !srcText.some((t) => t.includes("ThemeId")));
check("src: no THEME_META", !srcText.some((t) => t.includes("THEME_META")));

// 3. CSS: no [data-theme] blocks; :root is still the dark premium design.
const css = readFileSync("src/app/globals.css", "utf8");
check("css: no [data-theme] blocks", !css.includes("[data-theme="));
check("css: :root paper is #0A0A0C (10 10 12, v6)", css.includes("--paper: 10 10 12"));
check("css: :root accent is #D9A441 (217 164 65, v6)", css.includes("--accent: 217 164 65"));
check("css: no fest-* classes", !css.includes("fest-"));

// 4. Root layout: no data-theme, still sets lang.
const rootLayout = readFileSync("src/app/layout.tsx", "utf8");
check("root layout: no data-theme", !rootLayout.includes("data-theme="));
check("root layout: still renders <html lang=", rootLayout.includes("<html lang={lang}>"));

// 5. Locale layout: no FestivalDecorations, PromoBanner without theme.
const layout = readFileSync("src/app/[locale]/layout.tsx", "utf8");
check("locale layout: no FestivalDecorations import", !layout.includes("FestivalDecorations"));
check("locale layout: no <FestivalDecorations", !layout.includes("<FestivalDecorations"));
check("locale layout: renders PromoBanner", layout.includes("<PromoBanner"));
check("locale layout: PromoBanner has no theme prop", !layout.includes("theme={theme}"));

// 6. Settings API: theme keys not accepted, no THEME_IDS validation.
const route = readFileSync("src/app/api/admin/settings/route.ts", "utf8");
const allowedLine = route.split("\n").find((l) => l.includes("const ALLOWED_KEYS")) ?? "";
check("settings API: ALLOWED_KEYS has no site_theme", !allowedLine.includes("site_theme"));
check("settings API: ALLOWED_KEYS has no theme_schedules", !allowedLine.includes("theme_schedules"));
check("settings API: ALLOWED_KEYS has no promo_theme", !allowedLine.includes("promo_theme"));
check("settings API: no THEME_IDS", !route.includes("THEME_IDS"));
check("settings API: no isValidSchedulesJson", !route.includes("isValidSchedulesJson"));
check("settings API: still accepts site_status", allowedLine.includes("site_status"));
check("settings API: still accepts promo_enabled", allowedLine.includes("promo_enabled"));

// 7. Admin UI: no theme controls; Settings page still has status + promo.
const forms = readFileSync("src/components/admin/AdminForms.tsx", "utf8");
check("admin forms: no ThemeControl", !forms.includes("ThemeControl"));
check("admin forms: no ThemeScheduleControl", !forms.includes("ThemeScheduleControl"));
check("admin forms: PromoControl still present", forms.includes("PromoControl"));
check("admin forms: SiteStatusControl still present", forms.includes("SiteStatusControl"));
const settingsPage = readFileSync("src/app/admin/settings/page.tsx", "utf8");
check("settings page: no ThemeControl", !settingsPage.includes("ThemeControl"));
check("settings page: still renders SiteStatusControl", settingsPage.includes("<SiteStatusControl"));
check("settings page: still renders PromoControl", settingsPage.includes("<PromoControl"));

// 8. Seed: no theme setting rows seeded.
const seed = readFileSync("scripts/seed.ts", "utf8");
check("seed: no site_theme row", !seed.includes('{ key: "site_theme"'));
check("seed: no theme_schedules row", !seed.includes('{ key: "theme_schedules"'));
check("seed: no promo_theme row", !seed.includes('{ key: "promo_theme"'));
check("seed: promo_enabled still seeded", seed.includes('{ key: "promo_enabled"'));

// 9. Admin dict: no theme keys in either locale (zh/en parity).
const dict = readFileSync("src/lib/admin-dict.ts", "utf8");
check("admin dict: no theme.* keys", !dict.includes('"theme.'));
check("admin dict: no themeSchedule.* keys", !dict.includes('"themeSchedule.'));
check("admin dict: no settings.hint.theme", !dict.includes('"settings.hint.theme"'));
check("admin dict: siteStatus keys still present", dict.includes('"siteStatus.title"'));
check("admin dict: promo keys still present", dict.includes('"promo.title"'));

// 10. Promo banner: no theme tie-in; public-data: no theme read.
const promo = readFileSync("src/components/PromoBanner.tsx", "utf8");
check("promo banner: no theme prop", !promo.includes("ThemeId") && !promo.includes("promo.theme") && !promo.includes("theme,"));
check("promo banner: still renders when enabled", promo.includes("!promo.enabled"));
const publicData = readFileSync("src/lib/public-data.ts", "utf8");
check("public-data: no getEffectiveTheme", !publicData.includes("getEffectiveTheme"));
check("public-data: getPromo still present", publicData.includes("getPromo"));
check("public-data: PromoInfo has no theme field", !publicData.includes("theme: string"));

// 11. Seasonal props gone (mascot / blocks render the base look always).
const mascot = readFileSync("src/components/Mascot.tsx", "utf8");
check("mascot: no season prop", !mascot.includes("season?:") && !mascot.includes("season =") && !mascot.includes("season={"));
check("mascot: no SEASON_SUFFIX / ThemeSeason", !mascot.includes("SEASON_SUFFIX") && !mascot.includes("ThemeSeason"));
for (const f of ["src/components/ServiceBlock.tsx", "src/components/SkillBlock.tsx", "src/components/EmptyNote.tsx", "src/components/PetWidget.tsx"]) {
  const t = readFileSync(f, "utf8");
  check(`${f}: no season prop`, !t.includes("season"));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
