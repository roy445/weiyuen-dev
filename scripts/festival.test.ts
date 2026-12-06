// Festival decorations REMOVAL checks (redesign v3, step 1, 2026-12-06).
// Run: npx tsx scripts/festival.test.ts
//
// The Christmas snow / string lights and Halloween moon / bats / pumpkins /
// cobwebs were removed together with the whole theme system (see
// scripts/theme.test.ts): src/components/FestivalDecorations.tsx is a
// stub, the locale layout no longer renders it, and the fest-* CSS is
// gone. The site renders the single dark premium design always.
//
// History kept as negative checks: the timed mystery-code easter egg was
// removed 2026-12-01 at Wei's request ("WEIYUEN-DEV不用出現隱藏代碼"),
// and the big Christmas trees were removed 2026-12-05 ("大聖誕樹拿掉") —
// both removals must still hold.
import { readFileSync, readdirSync, existsSync } from "fs";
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

// 1. CSS: no fest keyframes, no fest classes, no [data-theme] blocks.
const css = readFileSync("src/app/globals.css", "utf8");
for (const key of ["fest-snow-fall", "fest-snow-sway", "fest-twinkle", "fest-bat-fly", "fest-bat-flap"]) {
  check(`css: no @keyframes ${key}`, !css.includes(`@keyframes ${key}`));
}
check("css: no .fest-decorations", !css.includes(".fest-decorations"));
check("css: no fest- classes at all", !css.includes("fest-"));
check("css: no [data-theme] blocks", !css.includes("[data-theme="));
check("css: :root still dark premium (v6 #0A0A0C)", css.includes("--paper: 10 10 12"));

// 2. Layout wiring: decorations no longer render; the announcement
//    banner still renders.
const layout = readFileSync("src/app/[locale]/layout.tsx", "utf8");
check("layout: no FestivalDecorations import", !layout.includes("FestivalDecorations"));
check("layout: no <FestivalDecorations", !layout.includes("<FestivalDecorations"));
check("layout: renders PromoBanner", layout.includes("<PromoBanner"));

// 3. FestivalDecorations.tsx is a stub (kept only because snapshot
//    pushes cannot delete files): no component, no exports.
const decor = readFileSync("src/components/FestivalDecorations.tsx", "utf8");
check("decorations: stub, no default export", !decor.includes("export default"));
check("decorations: stub, no exports at all", !/^\s*export /m.test(decor));
check("decorations: no ChristmasDecor", !decor.includes("ChristmasDecor"));
check("decorations: no HalloweenDecor", !decor.includes("HalloweenDecor"));
check("decorations: no ChristmasLights", !decor.includes("ChristmasLights"));
check("decorations: no Pumpkin / Bat / Cobweb", !decor.includes("Pumpkin") && !decor.includes("Bat") && !decor.includes("Cobweb"));
check("decorations: no snowflakes", !decor.includes("SNOWFLAKES"));

// 4. Mystery-code removal (Wei, 2026-12-01): still gone.
check("removed: src/lib/festival-code.ts deleted", !existsSync("src/lib/festival-code.ts"));
check("removed: src/components/FestivalCodeLayer.tsx deleted", !existsSync("src/components/FestivalCodeLayer.tsx"));
check("removed: layout does not import FestivalCodeLayer", !layout.includes("FestivalCodeLayer"));
check("removed: no .fest-code-layer CSS", !css.includes("fest-code-layer"));
const stray = srcFiles.filter((f) => /FestivalCodeLayer|festival-code|fest-code-layer/.test(readFileSync(f, "utf8")));
check("removed: no FestivalCodeLayer / festival-code reference in any src file", stray.length === 0, stray.length === 0 ? true : `found in ${stray.join(", ")}`);

// 5. No seasonal visuals left anywhere in src.
const srcText = srcFiles.map((f) => readFileSync(f, "utf8")).join("\n");
check("src: no FestivalDecorations reference", !srcText.includes("FestivalDecorations"));
check("src: no fest-snow / fest-bat class usage", !srcText.includes("fest-snow") && !srcText.includes("fest-bat"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
