// Theme resolution unit checks (src/lib/theme.ts).
// Run: npx tsc src/lib/theme.ts scripts/theme.test.ts --outDir /tmp/theme-test --module commonjs --target es2020 && node /tmp/theme-test/scripts/theme.test.js
import { resolveTheme, parseSchedules, todayTaipei, DEFAULT_SCHEDULES, isTheme, THEMES, THEME_META } from "../src/lib/theme";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

// 1. No manual, no schedules → festive defaults.
check("defaults: Halloween Oct 15", resolveTheme(null, [], "2026-10-15"), "halloween");
check("defaults: Halloween Oct 1 (inclusive)", resolveTheme(null, [], "2026-10-01"), "halloween");
check("defaults: Halloween Oct 31 (inclusive)", resolveTheme(null, [], "2026-10-31"), "halloween");
check("defaults: Christmas Dec 1", resolveTheme(null, [], "2026-12-01"), "christmas");
check("defaults: Christmas Dec 26 (inclusive)", resolveTheme(null, [], "2026-12-26"), "christmas");
check("defaults: Christmas Dec 27 → cute", resolveTheme(null, [], "2026-12-27"), "cute");
check("defaults: Nov 1 → cute", resolveTheme(null, [], "2026-11-01"), "cute");
check("defaults: Nov 30 → cute (regression: Halloween ends Oct 31)", resolveTheme(null, [], "2026-11-30"), "cute");
check("defaults: Jan 15 → cute", resolveTheme(null, [], "2027-01-15"), "cute");
check("defaults: Lunar New Year window", resolveTheme(null, [], "2027-02-01"), "spring-festival");
check("defaults: Lantern Festival window", resolveTheme(null, [], "2027-03-01"), "lantern");
check("defaults: Dragon Boat window", resolveTheme(null, [], "2027-06-01"), "dragon-boat");
check("defaults: Mid-Autumn window", resolveTheme(null, [], "2027-09-15"), "mid-autumn");
check("defaults: empty manual string = auto", resolveTheme("", [], "2026-12-10"), "christmas");
check("defaults: explicit DEFAULT_SCHEDULES same as []", resolveTheme(null, DEFAULT_SCHEDULES, "2026-10-20"), "halloween");

// 2. Manual override always wins (even over festive dates and schedules).
check("manual premium beats Christmas", resolveTheme("premium", [], "2026-12-10"), "premium");
check("manual cute beats Halloween", resolveTheme("cute", [], "2026-10-15"), "cute");
check("manual christmas in July", resolveTheme("christmas", [], "2026-07-04"), "christmas");
check("manual invalid value = auto", resolveTheme("banana", [], "2026-12-10"), "christmas");

// 3. Custom schedules (YYYY-MM-DD ranges).
const custom = parseSchedules(JSON.stringify([
  { theme: "christmas", start: "2026-11-20", end: "2026-11-25", enabled: true },
  { theme: "premium", start: "2026-11-26", end: "2026-11-30", enabled: true },
]));
check("custom: in first range", resolveTheme(null, custom, "2026-11-22"), "christmas");
check("custom: in second range", resolveTheme(null, custom, "2026-11-28"), "premium");
check("custom: before ranges → cute", resolveTheme(null, custom, "2026-11-19"), "cute");
check("custom: manual beats schedule", resolveTheme("halloween", custom, "2026-11-22"), "halloween");

// 4. Disabled schedules are skipped; when a custom list exists it replaces
//    the built-in defaults (so Oct 15 with only a Nov schedule → cute).
const disabled = parseSchedules(JSON.stringify([
  { theme: "christmas", start: "2026-12-01", end: "2026-12-26", enabled: false },
]));
check("disabled schedule skipped", resolveTheme(null, disabled, "2026-12-10"), "cute");
check("custom list replaces defaults", resolveTheme(null, custom, "2026-10-15"), "cute");

// 5. MM-DD recurring schedules + year-wrap ranges.
const recurring = parseSchedules(JSON.stringify([
  { theme: "halloween", start: "12-20", end: "01-05", enabled: true },
]));
check("recurring: Dec 25 in wrap range", resolveTheme(null, recurring, "2026-12-25"), "halloween");
check("recurring: Jan 3 in wrap range", resolveTheme(null, recurring, "2027-01-03"), "halloween");
check("recurring: Jan 10 outside wrap range", resolveTheme(null, recurring, "2027-01-10"), "cute");

// 6. parseSchedules drops invalid entries, caps at 20.
check("parse: invalid JSON → []", parseSchedules("not json").length, 0);
check("parse: null → []", parseSchedules(null).length, 0);
check("parse: bad theme dropped", parseSchedules(JSON.stringify([{ theme: "banana", start: "2026-01-01", end: "2026-01-31", enabled: true }, { theme: "cute", start: "2026-02-01", end: "2026-02-28", enabled: true }])).length, 1);
check("parse: bad date dropped", parseSchedules(JSON.stringify([{ theme: "cute", start: "13-40", end: "2026-02-28", enabled: true }])).length, 0);
check("parse: enabled defaults true", parseSchedules(JSON.stringify([{ theme: "cute", start: "2026-02-01", end: "2026-02-28" }]))[0].enabled, true);

// 7. todayTaipei returns YYYY-MM-DD.
check("todayTaipei format", /^\d{4}-\d{2}-\d{2}$/.test(todayTaipei()), true);

// 8. Gold / red / green colour themes (2026-12-05, Wei: 「把網站加入
//    金紅綠三種色彩主題」). Manual-only: valid themes, resolvable by
//    manual override, present in THEME_META — but NEVER in
//    DEFAULT_SCHEDULES (no auto-schedule dates) and never offered as
//    schedule themes (SCHEDULE_THEMES in AdminForms.tsx stays
//    cute/christmas/halloween/premium).
for (const t of ["gold", "red", "green"] as const) {
  check(`new theme: isTheme(${t})`, isTheme(t), true);
  check(`new theme: in THEMES`, THEMES.includes(t), true);
  check(`new theme: manual resolveTheme returns ${t}`, resolveTheme(t, [], "2026-07-04"), t);
  check(`new theme: THEME_META.${t} zh`, THEME_META[t].zh, t === "gold" ? "金色" : t === "red" ? "紅色" : "綠色");
  check(`new theme: THEME_META.${t} en`, THEME_META[t].en, t === "gold" ? "Gold" : t === "red" ? "Red" : "Green");
  check(`new theme: ${t} NOT in DEFAULT_SCHEDULES`, DEFAULT_SCHEDULES.some((s) => s.theme === t), false);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
