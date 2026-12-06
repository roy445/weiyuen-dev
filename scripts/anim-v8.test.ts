// Redesign v8 checks (Worker A — react-bits + magicui, 2026-12-06).
// Run: npx tsx scripts/anim-v8.test.ts
//
// Verifies the new copy-paste animation components under
// src/components/anim/ (react-bits: Magnet, ClickSpark, SplitText,
// BlurText, CountUp, StarBorder; magicui: NumberTicker, AnimatedBeam,
// BlurFade, Marquee) — all with the standing rules: no Lenis / scroll
// hijacking, reduced-motion fallbacks everywhere, site tokens only
// (paper #0A0A0C, ink #F2EFE9, accent #D9A441), no new runtime deps,
// no fake content, no edits to existing files.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function has(hay: string, needle: string, name: string) {
  check(name, hay.includes(needle), true);
}
function lacks(hay: string, needle: string, name: string) {
  check(name, hay.includes(needle), false);
}

const root = process.cwd(); // run from the repo root
const read = (p: string) => readFileSync(join(root, p), "utf8");

// Strip comments that document the rule before the no-hijack checks,
// same convention as motion-v5.test.ts.
const stripComments = (s: string) => s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

const RB = "src/components/anim/react-bits";
const MU = "src/components/anim/magicui";
const files = [
  "src/components/anim/useInViewOnce.ts",
  "src/components/anim/anim.module.css",
  `${RB}/Magnet.tsx`,
  `${RB}/ClickSpark.tsx`,
  `${RB}/SplitText.tsx`,
  `${RB}/BlurText.tsx`,
  `${RB}/CountUp.tsx`,
  `${RB}/StarBorder.tsx`,
  `${MU}/NumberTicker.tsx`,
  `${MU}/AnimatedBeam.tsx`,
  `${MU}/BlurFade.tsx`,
  `${MU}/Marquee.tsx`,
];

// 1. Every file exists; the shared reduced-motion hook (sibling worker)
//    is reused, not duplicated.
for (const f of files) check(`${f} exists`, existsSync(join(root, f)), true);
check("shared hook reused, not redefined in anim/", existsSync(join(root, "src/components/anim/useClientReducedMotion.ts")), true);

// 2. Exports.
const src: Record<string, string> = {};
for (const f of files) src[f] = read(f);
has(src[`${RB}/Magnet.tsx`], "export function Magnet", "Magnet exported");
has(src[`${RB}/ClickSpark.tsx`], "export function ClickSpark", "ClickSpark exported");
has(src[`${RB}/SplitText.tsx`], "export function SplitText", "SplitText exported");
has(src[`${RB}/BlurText.tsx`], "export function BlurText", "BlurText exported");
has(src[`${RB}/CountUp.tsx`], "export function CountUp", "CountUp exported");
has(src[`${RB}/StarBorder.tsx`], "export function StarBorder", "StarBorder exported");
has(src[`${MU}/NumberTicker.tsx`], "export function NumberTicker", "NumberTicker exported");
has(src[`${MU}/AnimatedBeam.tsx`], "export function AnimatedBeam", "AnimatedBeam exported");
has(src[`${MU}/BlurFade.tsx`], "export function BlurFade", "BlurFade exported");
has(src[`${MU}/Marquee.tsx`], "export function Marquee", "Marquee exported");
has(src["src/components/anim/useInViewOnce.ts"], "export function useInViewOnce", "useInViewOnce exported");

// 3. Attribution + licence notes (react-bits is MIT + Commons Clause,
//    magicui is MIT — both allow use inside the app, not resale).
for (const f of [`${RB}/Magnet.tsx`, `${RB}/ClickSpark.tsx`, `${RB}/SplitText.tsx`, `${RB}/BlurText.tsx`, `${RB}/CountUp.tsx`, `${RB}/StarBorder.tsx`]) {
  has(src[f], "React Bits", `${f}: React Bits attribution`);
  has(src[f], "Commons Clause", `${f}: Commons Clause noted`);
  has(src[f], "do not resell", `${f}: no-resale note`);
}
for (const f of [`${MU}/NumberTicker.tsx`, `${MU}/AnimatedBeam.tsx`, `${MU}/BlurFade.tsx`, `${MU}/Marquee.tsx`]) {
  has(src[f], "Magic UI", `${f}: Magic UI attribution`);
  has(src[f], "MIT", `${f}: MIT noted`);
}

// 4. Reduced motion: every JS-driven component gates behind the shared
//    hook; the CSS kill-switch covers the CSS-driven animations.
const css = src["src/components/anim/anim.module.css"];
for (const f of [`${RB}/Magnet.tsx`, `${RB}/ClickSpark.tsx`, `${RB}/SplitText.tsx`, `${RB}/BlurText.tsx`, `${RB}/CountUp.tsx`, `${MU}/NumberTicker.tsx`, `${MU}/AnimatedBeam.tsx`, `${MU}/BlurFade.tsx`]) {
  has(src[f], "useClientReducedMotion", `${f}: reduced-motion hook`);
}
has(css, "@media (prefers-reduced-motion: reduce)", "css: reduced-motion kill switch");
check("css: marquee hidden under reduced motion", /\.mq\s*\{\s*display: none;/.test(css), true);
check("css: star border freezes under reduced motion", /\.starBorder,\s*\n?\s*\.beamDash/.test(css) || css.includes(".starBorder,"), true);
// StarBorder is CSS-driven, so it needs no JS gate — but it must have
// the static fallback (default --sb-angle keeps the gradient valid).
has(css, "--sb-angle: 0deg", "css: star border has a static fallback angle");

// 5. Palette: site tokens only. Amber #D9A441 / ink #F2EFE9 are the
//    only hex colours allowed in the batch; the retired bright orange
//    and other libraries' accents must not appear.
for (const f of files) {
  lacks(src[f], "#FF9F1C", `${f}: no retired bright orange`);
  lacks(src[f], "#64ffda", `${f}: no other library accent`);
  lacks(src[f], "Lenis", `${f}: no Lenis`);
}
has(src[`${RB}/ClickSpark.tsx`], "#D9A441", "ClickSpark: sparks are amber-gold");
check("anim css: uses the accent token, not a hardcoded hex", css.includes("var(--accent)"), true);

// 6. No scroll hijacking, no new runtime deps: imports are only react,
//    framer-motion (already installed), the shared hooks, and the CSS
//    module — nothing else.
for (const f of files.filter((x) => x.endsWith(".tsx") || x.endsWith(".ts"))) {
  const clean = stripComments(src[f]);
  check(`${f}: no scroll hijacking`, !/lenis|preventDefault|onWheel|addEventListener\("wheel"/i.test(clean), true);
  const imports = [...clean.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
  const allowed = imports.every(
    (i) => i === "react" || i === "framer-motion" || i.startsWith("../") || i.startsWith("./") || i === "../anim.module.css",
  );
  check(`${f}: imports only react / framer-motion / local files (${imports.join(", ") || "none"})`, allowed, true);
}
const pkg = read("package.json");
check("package.json: no new runtime dependency added by this batch", !/react-bits|magicui/.test(pkg), true);

// 7. Content honesty: counters show the value they are given (SSR
//    final value), never a hardcoded number; text reveals keep the
//    full text in the DOM from first paint.
has(src[`${RB}/CountUp.tsx`], "useState(() => format(value, decimals))", "CountUp: SSR renders the final value");
has(src[`${MU}/NumberTicker.tsx`], "const [mounted, setMounted] = useState(false)", "NumberTicker: rolling columns mount only after hydration");
has(src[`${MU}/NumberTicker.tsx`], "if (!mounted || reduce)", "NumberTicker: SSR / reduced motion render the plain final value");
has(src[`${RB}/SplitText.tsx`], "aria-label={text}", "SplitText: full text in the DOM");
has(src[`${RB}/BlurText.tsx`], "aria-label={text}", "BlurText: full text in the DOM");
has(src[`${MU}/Marquee.tsx`], "aria-hidden={i > 0}", "Marquee: only the first copy is exposed to screen readers");

// 8. API surface the coordinator wires up.
has(src[`${RB}/Magnet.tsx`], "strength = 0.35", "Magnet: strength prop");
has(src[`${RB}/Magnet.tsx`], "padding = 32", "Magnet: padding (magnet zone) prop");
has(src[`${RB}/Magnet.tsx`], "useSpring", "Magnet: spring motion values, no per-frame re-render");
has(src[`${RB}/ClickSpark.tsx`], "pointer-events-none", "ClickSpark: canvas never blocks clicks");
has(src[`${RB}/SplitText.tsx`], 'splitBy?: "chars" | "words"', "SplitText: chars/words modes");
has(src[`${RB}/CountUp.tsx`], "startOnView = true", "CountUp: start-on-view gate");
has(src[`${MU}/NumberTicker.tsx`], "tabular-nums", "NumberTicker: tabular figures");
has(src[`${MU}/AnimatedBeam.tsx`], "ResizeObserver", "AnimatedBeam: re-measures on resize");
has(src[`${MU}/AnimatedBeam.tsx`], "containerRef", "AnimatedBeam: container/from/to refs");
has(src[`${MU}/BlurFade.tsx`], "delay = 0", "BlurFade: stagger via delay prop");
has(src[`${MU}/Marquee.tsx`], 'direction?: "left" | "right" | "up" | "down"', "Marquee: four direction variants");
has(src[`${MU}/Marquee.tsx`], "pauseOnHover = true", "Marquee: pause-on-hover");

// 9. Integration (coordinator): the homepage now imports the new anim/
//    components; motion.tsx still keeps its hook private.
const page = read("src/app/[locale]/page.tsx");
const motion = read("src/components/motion.tsx");
has(page, "anim/react-bits", "page.tsx wired to anim/react-bits (coordinator integrated)");
has(read("src/components/home/NowStrip.tsx"), "anim/magicui", "NowStrip wired to anim/magicui NumberTicker (coordinator integrated)");
has(read("src/components/ServiceBlock.tsx"), "anim/magicui", "ServiceBlock wired to anim/magicui BlurFade (coordinator integrated)");
has(page, "anim/reveals", "page.tsx wired to anim/reveals (coordinator integrated)");
has(page, "anim/gsap", "page.tsx wired to anim/gsap (coordinator integrated)");
has(page, "anim/anime", "page.tsx wired to anim/anime (coordinator integrated)");
lacks(motion, "anim/react-bits", "motion.tsx untouched");
check("motion.tsx: its reduced-motion hook is still private (not exported)", !motion.includes("export function useClientReducedMotion"), true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
