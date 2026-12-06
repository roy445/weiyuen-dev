// Festival decorations unit checks (src/app/globals.css,
// src/app/[locale]/layout.tsx, src/components/FestivalDecorations.tsx).
// Run: npx tsx scripts/festival.test.ts
//
// The timed mystery-code easter egg was REMOVED 2026-12-01 at Wei's
// request ("WEIYUEN-DEV不用出現隱藏代碼"): src/lib/festival-code.ts and
// src/components/FestivalCodeLayer.tsx are deleted, the locale layout no
// longer renders a code layer, and this suite asserts the removal holds
// (no references anywhere in src). All other festival decorations stay:
// Christmas snow / string lights, Halloween moon / bats /
// pumpkins / cobwebs, and the themes themselves. The big Christmas
// trees were REMOVED 2026-12-05 at Wei's request ("大聖誕樹拿掉") and
// this suite asserts the removal holds (no ChristmasTree component or
// usage left in FestivalDecorations.tsx).
import { readFileSync, readdirSync, existsSync } from "fs";
import { join } from "path";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected?: unknown) {
  const ok = expected === undefined ? actual === true : actual === expected;
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

// 1. CSS: festival keyframes + reduced-motion kill-switch exist, Christmas
//    palette is deepened red-green on a DARK base (redesign v2, 2026-12-06:
//    dark evergreen paper, evergreen accent, cranberry honey).
const css = readFileSync("src/app/globals.css", "utf8");
for (const key of ["fest-snow-fall", "fest-snow-sway", "fest-twinkle", "fest-bat-fly", "fest-bat-flap"]) {
  check(`css: @keyframes ${key}`, css.includes(`@keyframes ${key}`));
}
check("css: reduced-motion hides .fest-decorations", css.includes(".fest-decorations { display: none !important; }"));
const christmasBlock = css.split('[data-theme="christmas"]')[1]?.split("[data-theme=")[0] ?? "";
check("css: christmas paper is dark evergreen", christmasBlock.includes("--paper: 12 20 15"));
check("css: christmas accent is evergreen green", christmasBlock.includes("--accent: 52 211 153"));
check("css: christmas honey is cranberry red", christmasBlock.includes("--honey: 196 44 48"));

// 2. Layout wiring: decorations render from the locale layout; the
//    announcement banner still renders (the code layer used to sit next
//    to it — it must not come back).
const layout = readFileSync("src/app/[locale]/layout.tsx", "utf8");
check("layout: imports FestivalDecorations", layout.includes('import FestivalDecorations from "@/components/FestivalDecorations"'));
check("layout: renders <FestivalDecorations theme={theme} />", layout.includes("<FestivalDecorations theme={theme} />"));
check("layout: renders PromoBanner", layout.includes("<PromoBanner"));

// 3. Mystery-code removal (Wei, 2026-12-01): no code chip anywhere.
//    Files deleted, no imports, no CSS, no component usage left in src.
check("removed: src/lib/festival-code.ts deleted", !existsSync("src/lib/festival-code.ts"));
check("removed: src/components/FestivalCodeLayer.tsx deleted", !existsSync("src/components/FestivalCodeLayer.tsx"));
check("removed: layout does not import FestivalCodeLayer", !layout.includes("FestivalCodeLayer"));
check("removed: no .fest-code-layer CSS", !css.includes("fest-code-layer"));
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
const stray = srcFiles.filter((f) => /FestivalCodeLayer|festival-code|fest-code-layer/.test(readFileSync(f, "utf8")));
check("removed: no FestivalCodeLayer / festival-code reference in any src file", stray.length === 0, stray.length === 0 ? true : `found in ${stray.join(", ")}`);

// 4. Decorations still render the seasonal visuals (spot-check the SVG
//    builders still exist — the removal touched only the code chip).
//    The big Christmas trees were removed 2026-12-05 (Wei: 「大聖誕樹拿掉」):
//    ChristmasTree must NOT exist anymore, while snow and the string
//    lights stay.
const decor = readFileSync("src/components/FestivalDecorations.tsx", "utf8");
for (const part of ["ChristmasDecor", "HalloweenDecor", "ChristmasLights", "Pumpkin"]) {
  check(`decorations: ${part} still present`, decor.includes(part));
}
check("decorations: ChristmasTree removed", !decor.includes("ChristmasTree"));
check("decorations: snow still renders (fest-snow)", decor.includes("fest-snow"));
check("decorations: string lights still render (ChristmasLights usage)", decor.includes("<ChristmasLights />"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
