// Atmosphere checks (redesign v4, 2026-12-06) — refs #4 (starfield),
// #5 (firefly accents), #7 (restraint), #8 (neural-network: SKIPPED).
// Run: npx tsx scripts/atmosphere.test.ts
//
// What was built:
//  - Starfield.tsx: plain Canvas 2D starfield + fireflies, fixed behind
//    content, throttled rAF, pauses when hidden/offscreen, DPR capped,
//    fully off under prefers-reduced-motion.
//  - PageTransition.tsx (redesign v8, item 8): own 3-phase state machine
//    (idle → exiting → entering → idle), 120ms exit / 600ms sampled-spring
//    enter, keyed by the machine's currentKey (= the pathname), no
//    AnimatePresence, no framer-motion, two-layer reduced-motion.
//  - Locale layout mounts <Starfield /> and wraps children in
//    <PageTransition> (replacing the 0.45s PageFade).
// What was NOT built (deliberate cuts):
//  - No neural-network canvas (#8): the hero is owned by Worker A (3D
//    skill keyboard); a network canvas would be a second competing 3D
//    element. The starfield is the single ambient accent.
//  - No new Reveal/Stagger variant: motion.tsx already has Reveal,
//    Stagger and StaggerItem — no gap to fill, no duplication.
//  - No three.js, no Lenis, no scroll hijacking, no new dependencies.
import { readFileSync, existsSync, readdirSync } from "fs";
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
const srcText = readAll(srcFiles);
const read = (f: string) => readFileSync(f, "utf8");

const starfield = read("src/components/Starfield.tsx");
const starCss = read("src/components/Starfield.module.css");
const transition = read("src/components/PageTransition.tsx");
const transCss = read("src/components/PageTransition.module.css");
const layout = read("src/app/[locale]/layout.tsx");
const motion = read("src/components/motion.tsx");
const css = read("src/app/globals.css");
const pkg = read("package.json");

// 1. New files exist.
check("starfield: Starfield.tsx exists", existsSync("src/components/Starfield.tsx"));
check("starfield: Starfield.module.css exists", existsSync("src/components/Starfield.module.css"));
check("transition: PageTransition.tsx exists", existsSync("src/components/PageTransition.tsx"));
check("transition: PageTransition.module.css exists", existsSync("src/components/PageTransition.module.css"));

// 2. Starfield: plain Canvas 2D, no three.js, no new dependencies.
check("starfield: uses <canvas>", starfield.includes("<canvas"));
check("starfield: plain Canvas 2D (getContext 2d)", starfield.includes('getContext("2d")'));
check("starfield: no three.js import", !/\bfrom\s+["']three["']/.test(starfield) && !starfield.includes("new THREE"));
check("package: no three.js dependency", !pkg.includes('"three"'));
check("starfield: no Lenis (no import / instantiation)", !starfield.includes('from "lenis"') && !starfield.includes("new Lenis"));
check("starfield: no preventDefault / scroll hijack", !starfield.includes(".preventDefault(") && !starfield.includes('addEventListener("wheel"'));

// 3. Starfield: fully OFF under prefers-reduced-motion (no canvas at all).
check("starfield: checks prefers-reduced-motion", starfield.includes("prefers-reduced-motion: reduce"));
check("starfield: renders nothing when reduced (return null)", starfield.includes("if (!enabled) return null"));
check("starfield: canvas is aria-hidden", starfield.includes('aria-hidden="true"'));

// 4. Starfield: performance guards — ~30fps cap, pause when hidden /
// offscreen, DPR capped at 2.
check("starfield: rAF loop", starfield.includes("requestAnimationFrame"));
check("starfield: ~30fps cap (FRAME_MS = 1000 / 30)", starfield.includes("1000 / 30"));
check("starfield: pauses on tab hidden (visibilitychange + document.hidden)", starfield.includes("visibilitychange") && starfield.includes("document.hidden"));
check("starfield: pauses offscreen (IntersectionObserver)", starfield.includes("IntersectionObserver"));
check("starfield: DPR capped at 2", starfield.includes("Math.min(window.devicePixelRatio || 1, MAX_DPR)") && starfield.includes("MAX_DPR = 2"));
check("starfield: cancels rAF on unmount", starfield.includes("cancelAnimationFrame"));

// 5. Starfield: never blocks clicks or causes horizontal overflow.
check("starfield css: position fixed", starCss.includes("position: fixed"));
check("starfield css: inset 0 (full viewport, no vw widths)", starCss.includes("inset: 0") && !starCss.includes("100vw"));
check("starfield css: pointer-events none", starCss.includes("pointer-events: none"));
check("starfield css: behind content (z-index -1)", starCss.includes("z-index: -1"));
check("starfield: no 100vw anywhere", !starfield.includes("100vw"));

// 6. Firefly accents: sparse, warm orange, folded into the same canvas.
check("starfield: fireflies in same canvas", /firefl/i.test(starfield) && starfield.includes("FIREFLY_COUNT"));
check("starfield: fireflies sparse (6, not a swarm)", starfield.includes("FIREFLY_COUNT = 6"));
check("starfield: warm-amber firefly colour (v6 #D9A441)", starfield.includes("217, 164, 65"));
check("starfield: stars sparse (capped at 90)", starfield.includes("Math.min(90"));

// 7. Page transition (redesign v8, item 8): 3-phase machine, 120ms exit /
// 600ms sampled-spring enter, keyed by the machine's currentKey (= the
// pathname), respects reduced motion (JS gate + CSS kill-switch), no
// AnimatePresence (fragile in App Router layouts — see PageTransition.tsx
// header), no Lenis, no scroll hijack.
check("transition: no AnimatePresence (no framer-motion import / JSX use)", !/<AnimatePresence/.test(transition) && !/from\s+["']framer-motion["']/.test(transition));
check("transition: keyed by pathname (machine currentKey = pathname, replays on navigation)", transition.includes("usePathname") && transition.includes("key={state.currentKey}"));
check("transition css: 120ms exit / 600ms enter (0.12s / 0.6s)", transCss.includes("0.12s") && transCss.includes("0.6s"));
check("transition css: fade + slight rise only", transCss.includes("opacity: 0") && transCss.includes("translateY(10px)"));
check("transition: respects reduced motion (JS gate)", transition.includes("useClientReducedMotion") && transition.includes("if (reduce) return <>{children}</>"));
check("transition css: reduced-motion media query kills animation", transCss.includes("@media (prefers-reduced-motion: reduce)") && transCss.includes("animation: none"));
check("transition: no Lenis / preventDefault (no import, instantiation or call)", !transition.includes('from "lenis"') && !transition.includes("new Lenis") && !transition.includes(".preventDefault("));

// 8. Locale layout: mounts Starfield, wraps children in PageTransition,
// PageFade replaced (not duplicated).
check("layout: imports Starfield", layout.includes('import Starfield from "@/components/Starfield"'));
check("layout: imports PageTransition", layout.includes('import PageTransition from "@/components/PageTransition"'));
check("layout: mounts <Starfield />", layout.includes("<Starfield />"));
check("layout: wraps children in <PageTransition>", layout.includes("<PageTransition>{children}</PageTransition>"));
check("layout: PageFade no longer used here", !layout.includes("PageFade"));
check("layout: no Lenis", !layout.includes("Lenis"));

// 9. Reveals audit: motion.tsx already has Reveal + Stagger +
// StaggerItem — no gap, so no duplicate was added.
check("motion: Reveal exists", motion.includes("export function Reveal"));
check("motion: Stagger exists", motion.includes("export function Stagger"));
check("motion: StaggerItem exists", motion.includes("export function StaggerItem"));
check("motion: PageFade left untouched (still exported)", motion.includes("export function PageFade"));

// 10. Neural-network canvas (#8): SKIPPED by design — no network canvas
// anywhere in src, and the decision is documented in Starfield.tsx.
check("src: no neural-network canvas component", !srcText.some((t) => /neural/i.test(t) && /canvas/i.test(t) && !t.includes("SKIPPED")));
check("starfield: skip decision documented", starfield.includes("SKIPPED") && starfield.includes("Worker A"));

// 11. Invariants: globals.css untouched by this work, no themes, no
// festival decor, no new dependencies.
check("css: no starfield/page-transition classes leaked into globals.css", !css.includes("starfield") && !css.includes("page-transition"));
check("css: still no [data-theme] blocks", !css.includes("[data-theme="));
check("src: no data-theme=", !srcText.some((t) => t.includes("data-theme=")));
check("src: no snow/lights/garland (festival decor stays removed)", !srcText.some((t) => /snowfall|garland|christmas-snow/i.test(t)));
check("css: overflow-x safety net intact", css.includes("overflow-x: clip"));

console.log(`\natmosphere: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
