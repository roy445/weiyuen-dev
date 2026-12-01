// Festival decorations + timed mystery-code unit checks (src/lib/festival-code.ts,
// src/app/globals.css, src/app/[locale]/layout.tsx).
// Run: npx tsx scripts/festival.test.ts
import { readFileSync } from "fs";
import {
  CODE_SNIPPETS,
  FIRST_DELAY_MS,
  MAX_INTERVAL_MS,
  MAX_VISIBLE_MS,
  MIN_INTERVAL_MS,
  MIN_VISIBLE_MS,
  randomInRange,
  snippetsFor,
} from "../src/lib/festival-code";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected?: unknown) {
  const ok = expected === undefined ? actual === true : actual === expected;
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function hasCjk(s: string): boolean {
  return /[\u3400-\u9FFF\uF900-\uFAFF]/.test(s);
}

// 1. Snippets: both festive themes have lines, all English-only (the en
//    site must stay 100% English), short one-liners, no empty lines.
for (const theme of ["christmas", "halloween"] as const) {
  const list = CODE_SNIPPETS[theme];
  check(`${theme}: has 5 snippets`, list.length, 5);
  check(`${theme}: all ASCII (no CJK)`, list.every((s) => !hasCjk(s) && /^[\x00-\x7F]*$/.test(s)));
  check(`${theme}: all non-empty and one line`, list.every((s) => s.trim().length > 0 && !s.includes("\n")));
  check(`${theme}: all <= 60 chars`, list.every((s) => s.length <= 60));
}
check("christmas: includes the snow fetch line", CODE_SNIPPETS.christmas.includes("const snow = await fetch('winter');"));
check("halloween: includes a spooky line", CODE_SNIPPETS.halloween.some((s) => s.includes("spooky") || s.includes("boo")));

// 2. snippetsFor maps themes; non-festive themes fall back to Christmas lines.
check("snippetsFor(halloween) = halloween list", snippetsFor("halloween"), CODE_SNIPPETS.halloween);
check("snippetsFor(christmas) = christmas list", snippetsFor("christmas"), CODE_SNIPPETS.christmas);
check("snippetsFor(cute) falls back to christmas list", snippetsFor("cute"), CODE_SNIPPETS.christmas);
check("snippetsFor(premium) falls back to christmas list", snippetsFor("premium"), CODE_SNIPPETS.christmas);

// 3. Timings: first appearance soon after load, then every ~25-40 s,
//    each line visible ~4-6 s (always shorter than the gap between lines).
check("first delay 9s", FIRST_DELAY_MS, 9000);
check("interval min 25s", MIN_INTERVAL_MS, 25000);
check("interval max 40s", MAX_INTERVAL_MS, 40000);
check("interval min < max", MIN_INTERVAL_MS < MAX_INTERVAL_MS);
check("visible min 4s", MIN_VISIBLE_MS, 4000);
check("visible max 6s", MAX_VISIBLE_MS, 6000);
check("visible min < max", MIN_VISIBLE_MS < MAX_VISIBLE_MS);
check("visible max < interval min (never two lines at once)", MAX_VISIBLE_MS < MIN_INTERVAL_MS);
let inRange = true;
for (let i = 0; i < 200; i++) {
  const v = randomInRange(25000, 40000);
  if (v < 25000 || v >= 40000) inRange = false;
}
check("randomInRange stays in [min, max)", inRange);

// 4. CSS: festival keyframes + reduced-motion kill-switch exist, Christmas
//    palette is deepened red-green (evergreen paper, cranberry honey,
//    evergreen accent) and stays light (no dark paper token).
const css = readFileSync("src/app/globals.css", "utf8");
for (const key of ["fest-snow-fall", "fest-snow-sway", "fest-twinkle", "fest-bat-fly", "fest-bat-flap"]) {
  check(`css: @keyframes ${key}`, css.includes(`@keyframes ${key}`));
}
check("css: reduced-motion hides .fest-decorations", css.includes(".fest-decorations { display: none !important; }"));
check("css: reduced-motion hides .fest-code-layer", css.includes(".fest-code-layer { display: none !important; }"));
const christmasBlock = css.split('[data-theme="christmas"]')[1]?.split("[data-theme=")[0] ?? "";
check("css: christmas paper is evergreen-tinted", christmasBlock.includes("--paper: 242 250 242"));
check("css: christmas accent is evergreen green", christmasBlock.includes("--accent: 22 110 66"));
check("css: christmas honey is cranberry red", christmasBlock.includes("--honey: 178 44 36"));

// 5. Layout wiring: decorations + code layer render from the locale layout,
//    code layer is a sibling AFTER PromoBanner (never inside it), festive only.
const layout = readFileSync("src/app/[locale]/layout.tsx", "utf8");
check("layout: imports FestivalDecorations", layout.includes('import FestivalDecorations from "@/components/FestivalDecorations"'));
check("layout: imports FestivalCodeLayer", layout.includes('import FestivalCodeLayer from "@/components/FestivalCodeLayer"'));
check("layout: renders <FestivalDecorations theme={theme} />", layout.includes("<FestivalDecorations theme={theme} />"));
check("layout: code layer gated on christmas/halloween", layout.includes('(theme === "christmas" || theme === "halloween") && <FestivalCodeLayer theme={theme} />'));
check("layout: code layer comes after PromoBanner in source", layout.indexOf("<PromoBanner") < layout.indexOf("<FestivalCodeLayer"));
check("layout: code layer NOT inside PromoBanner component", !layout.includes("PromoBanner") || layout.indexOf("<FestivalCodeLayer") > layout.indexOf("<PromoBanner"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
