// Motion-primitives checks (Worker B, v8, 2026-12-06).
// Run: npx tsx scripts/motion-primitives-v8.test.ts
//
// Verifies the three new motion-primitives components (GlidingTabs,
// SpringAccordion, TextMorph — adapted from ibelick/motion-primitives,
// MIT) plus the shared reduced-motion hook: gliding pill, spring
// height accordion, word morph — all recolored to the En.DEV tokens
// (paper #0A0A0C, ink #F2EFE9, accent #D9A441), all OFF under
// prefers-reduced-motion, no new dependency (framer-motion ^11.3.0
// already installed), no Lenis / scroll hijacking, no fake content,
// no invented role words.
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
const stripComments = (s: string) => s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

const hook = read("src/components/anim/useClientReducedMotion.ts");
const tabs = read("src/components/anim/motion-primitives/GlidingTabs.tsx");
const accordion = read("src/components/anim/motion-primitives/SpringAccordion.tsx");
const morph = read("src/components/anim/motion-primitives/TextMorph.tsx");
const index = read("src/components/anim/motion-primitives/index.ts");
const pkg = read("package.json");

// 1. Files exist, exports present.
for (const p of [
  "src/components/anim/useClientReducedMotion.ts",
  "src/components/anim/motion-primitives/GlidingTabs.tsx",
  "src/components/anim/motion-primitives/SpringAccordion.tsx",
  "src/components/anim/motion-primitives/TextMorph.tsx",
  "src/components/anim/motion-primitives/index.ts",
]) check(`${p} exists`, existsSync(join(root, p)), true);
has(hook, "export function useClientReducedMotion", "hook: exports useClientReducedMotion");
has(hook, "export function prefersReducedMotionNow", "hook: exports prefersReducedMotionNow");
has(tabs, "export function GlidingTabs", "tabs: exports GlidingTabs");
has(accordion, "export function SpringAccordion", "accordion: exports SpringAccordion");
has(morph, "export function TextMorph", "morph: exports TextMorph");
has(index, "export { GlidingTabs", "index: re-exports GlidingTabs");
has(index, "export { SpringAccordion", "index: re-exports SpringAccordion");
has(index, "export { TextMorph", "index: re-exports TextMorph");

// 2. Shared hook: same SSR-safe pattern as motion.tsx (false on
//    server, flips after mount) — never framer-motion useReducedMotion.
has(hook, 'window.matchMedia("(prefers-reduced-motion: reduce)")', "hook: matchMedia reduced-motion query");
has(hook, "useState(false)", "hook: SSR-safe initial false");
check("hook: no framer-motion useReducedMotion in code (hydration risk)", stripComments(hook).includes("useReducedMotion"), false);

// 3. GlidingTabs: layoutId pill, tablist semantics, keyboard support.
has(tabs, 'role="tablist"', "tabs: tablist role");
has(tabs, 'role="tab"', "tabs: tab roles");
has(tabs, "aria-selected", "tabs: aria-selected on tabs");
has(tabs, "layoutId={layoutId}", "tabs: shared layoutId gliding pill");
has(tabs, "stiffness: 500", "tabs: spring pill (stiffness 500)");
has(tabs, "ArrowRight", "tabs: ArrowRight keyboard nav");
has(tabs, "ArrowLeft", "tabs: ArrowLeft keyboard nav");
has(tabs, "Home", "tabs: Home key");
has(tabs, "End", "tabs: End key");
has(tabs, "onChange(tab.id)", "tabs: controlled — parent owns active tab");
has(tabs, "useClientReducedMotion", "tabs: reduced-motion gate");
has(tabs, "bg-accent/15", "tabs: active pill is amber wash (token)");
has(tabs, "border-accent/40", "tabs: active pill amber border (token)");
check("tabs: pill is static under reduced motion (no layoutId)", /reduce \? \([\s\S]*?<span aria-hidden className="absolute inset-0 rounded-full border border-accent\/40 bg-accent\/15" \/>/.test(tabs), true);
// preventDefault appears ONLY in the arrow/Home/End key handler
// (keyboard nav), never on wheel/scroll.
check("tabs: preventDefault only in keydown handler (4x)", (stripComments(tabs).match(/preventDefault/g) || []).length, 4);
check("tabs: no wheel listener", /addEventListener\("wheel"|onWheel/.test(stripComments(tabs)), false);

// 4. SpringAccordion: spring height to auto, ARIA wiring, single-open default.
has(accordion, "AnimatePresence", "accordion: AnimatePresence for exit");
has(accordion, 'height: "auto"', "accordion: spring height to auto");
has(accordion, "aria-expanded", "accordion: aria-expanded on headers");
has(accordion, "aria-controls", "accordion: aria-controls on headers");
has(accordion, 'role="region"', "accordion: panel regions");
has(accordion, "allowMultiple = false", "accordion: single-open by default");
has(accordion, "defaultOpenId", "accordion: defaultOpenId prop");
has(accordion, "useClientReducedMotion", "accordion: reduced-motion gate");
check("accordion: content comes from caller props only (no hardcoded steps)", accordion.includes("content: ReactNode") && !/howStep|Step 1|Step 2/.test(accordion), true);
check("accordion: toggle has no side effect inside setState updater", !/setOpenIds\(\(prev\)/.test(accordion), true);

// 5. TextMorph: popLayout morph with blur, words from props only.
has(morph, 'mode="popLayout"', "morph: AnimatePresence popLayout");
has(morph, 'filter: "blur(4px)"', "morph: blur in/out");
has(morph, 'filter: "blur(0px)"', "morph: blur resolves to sharp");
has(morph, "intervalMs = 2600", "morph: 2600ms default interval");
has(morph, "visibilitychange", "morph: pauses when tab hidden");
has(morph, "useClientReducedMotion", "morph: reduced-motion gate");
has(morph, "words[0]", "morph: static first word under reduced motion");
check("morph: words come from props, none hardcoded", !/words = \[/.test(morph) && morph.includes("words: string[]"), true);
check("morph: rotating word is aria-hidden + sr-only full list", morph.includes('aria-hidden') && morph.includes('className="sr-only"'), true);
check("morph: header documents the real-word sources", morph.includes("referralIntro") && morph.includes("heroIntro") && morph.includes("roleLine"), true);

// 6. Palette: no hex colours anywhere in the new components —
//    everything goes through the Tailwind tokens.
for (const [label, src] of [["hook", hook], ["tabs", tabs], ["accordion", accordion], ["morph", morph]] as const) {
  check(`${label}: no hardcoded hex colour`, /#[0-9A-Fa-f]{3,8}\b/.test(stripComments(src)), false);
}
check("all: no bright orange #FF9F1C (v6 recolor)", !/#FF9F1C/i.test(tabs + accordion + morph), true);

// 7. No new dependency: framer-motion was already installed;
//    motion-primitives itself is copy-paste, not an npm package.
check("pkg: framer-motion already present (^11.3.0)", pkg.includes('"framer-motion":"^11.3.0"'), true);
check("pkg: no motion-primitives dependency added", pkg.includes("motion-primitives"), false);

// 8. Standing rules in every new file.
for (const [label, src] of [["hook", hook], ["tabs", tabs], ["accordion", accordion], ["morph", morph]] as const) {
  const clean = stripComments(src);
  check(`${label}: no Lenis`, /lenis/i.test(clean), false);
  check(`${label}: no scroll hijacking`, /onWheel|addEventListener\("wheel"|scrollIntoView/.test(clean), false);
  check(`${label}: no mascot`, /fox|阿狐/i.test(clean), false);
  check(`${label}: no theme switcher`, /theme|darkMode|data-theme/i.test(clean), false);
}

// 9. Integration (coordinator): SkillsOverview + HowIWork are now wired
//    to anim/motion-primitives; the locale layout and motion.tsx are not.
for (const [label, p] of [
  ["SkillsOverview", "src/components/home/SkillsOverview.tsx"],
  ["HowIWork", "src/components/home/HowIWork.tsx"],
] as const) {
  const src = read(p);
  check(`${label}: wired to anim/motion-primitives (coordinator integrated)`, src.includes("anim/motion-primitives"), true);
}
for (const [label, p] of [
  ["locale layout", "src/app/[locale]/layout.tsx"],
  ["motion.tsx", "src/components/motion.tsx"],
] as const) {
  const src = read(p);
  check(`${label}: not wired to anim/motion-primitives`, !src.includes("anim/motion-primitives"), true);
}
check("motion.tsx: useClientReducedMotion still private (hook duplicated, not edited in)", !read("src/components/motion.tsx").includes("export function useClientReducedMotion"), true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
