// Redesign v8 checks (Worker D — concept/restraint/transitions track, 2026-12-06).
// Run: npx tsx scripts/motion-v8-worker-d.test.ts
//
// Verifies: the PageTransition state machine + sampled-spring enter
// (kentcdodds.com pattern, study-only), the GalleryReveal cover/thumb
// reveals (portfolio-website pattern, study-only), the CategoryMark
// SVG/CSS category art (Lottie decision: option (a) — no lottie-web,
// no invented proficiency), the restraint gate, the OGL concept-only
// assessment, and the folio-2025 concept note — all with the standing
// rules: no Lenis / scroll hijacking, reduced-motion fallbacks
// everywhere, tokens only (#0A0A0C / #F2EFE9 / #D9A441), no fake
// content, no mascot, no theme switcher, no three.js / physics WASM.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  pageTransitionReducer,
  PAGE_TRANSITION_EXIT_MS,
  PAGE_TRANSITION_ENTER_MS,
  type PageTransitionState,
} from "../src/components/anim/pageTransitionMachine";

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

const machine = read("src/components/anim/pageTransitionMachine.ts");
const pageTransition = read("src/components/PageTransition.tsx");
const pageTransitionCss = read("src/components/PageTransition.module.css");
const gallery = read("src/components/anim/GalleryReveal.tsx");
const galleryCss = read("src/components/anim/GalleryReveal.module.css");
const categoryMark = read("src/components/anim/CategoryMark.tsx");
const categoryMarkCss = read("src/components/anim/CategoryMark.module.css");
const gate = read("src/components/anim/RESTRAINT_GATE.md");
const ogl = read("src/components/anim/ogl/ASSESSMENT.md");
const folio = read("../goals/weiyuen-dev-personal-developer-brand-website/animation-v8-worker-d-folio-2025-concept.md");
const pkg = read("package.json");
const layout = read("src/app/[locale]/layout.tsx");

// 1. State machine — runtime tests on the pure reducer (no React/DOM).
const idle: PageTransitionState = { phase: "idle", currentKey: "/zh-TW", nextKey: null };
check("machine: NAVIGATE from idle enters exiting with nextKey", JSON.stringify(pageTransitionReducer(idle, { type: "NAVIGATE", key: "/zh-TW/projects" })), JSON.stringify({ phase: "exiting", currentKey: "/zh-TW", nextKey: "/zh-TW/projects" }));
check("machine: NAVIGATE to same key is a no-op", pageTransitionReducer(idle, { type: "NAVIGATE", key: "/zh-TW" }), idle);
check("machine: NAVIGATE to key already heading to is a no-op", pageTransitionReducer({ phase: "exiting", currentKey: "/zh-TW", nextKey: "/en" }, { type: "NAVIGATE", key: "/en" }).nextKey, "/en");
check("machine: mid-flight NAVIGATE overwrites nextKey (latest wins, no queue)", pageTransitionReducer({ phase: "entering", currentKey: "/en", nextKey: null }, { type: "NAVIGATE", key: "/en/projects" }).nextKey, "/en/projects");
check("machine: EXIT_DONE swaps to entering on the new key", JSON.stringify(pageTransitionReducer({ phase: "exiting", currentKey: "/zh-TW", nextKey: "/en" }, { type: "EXIT_DONE" })), JSON.stringify({ phase: "entering", currentKey: "/en", nextKey: null }));
check("machine: stray EXIT_DONE outside exiting is a no-op", pageTransitionReducer(idle, { type: "EXIT_DONE" }), idle);
check("machine: ENTER_DONE settles to idle", JSON.stringify(pageTransitionReducer({ phase: "entering", currentKey: "/en", nextKey: null }, { type: "ENTER_DONE" })), JSON.stringify({ phase: "idle", currentKey: "/en", nextKey: null }));
check("machine: ENTER_DONE with pending key goes back to exiting", pageTransitionReducer({ phase: "entering", currentKey: "/en", nextKey: "/en/projects" }, { type: "ENTER_DONE" }).phase, "exiting");
check("machine: stray ENTER_DONE outside entering is a no-op", pageTransitionReducer(idle, { type: "ENTER_DONE" }), idle);
check("machine: exit is fast (120ms)", PAGE_TRANSITION_EXIT_MS, 120);
check("machine: enter is 600ms", PAGE_TRANSITION_ENTER_MS, 600);

// 2. PageTransition component: owns the machine, mounts in the layout,
//    locale switch + project-detail enter/exit flow through the pathname key.
check("pageTransition: component file exists", existsSync(join(root, "src/components/PageTransition.tsx")), true);
has(pageTransition, "pageTransitionReducer", "pageTransition: uses the state machine");
has(pageTransition, 'useClientReducedMotion', "pageTransition: reduced-motion hook");
has(pageTransition, "usePathname", "pageTransition: keyed by pathname (locale switch + detail pages)");
has(pageTransition, "EXIT_DONE", "pageTransition: dispatches EXIT_DONE after the exit");
has(pageTransition, "onAnimationEnd", "pageTransition: settles on animation end");
has(pageTransition, "e.target === e.currentTarget", "pageTransition: ignores bubbled animationend from descendants (would cut the enter short)");
has(pageTransition, "PAGE_TRANSITION_ENTER_MS + 150", "pageTransition: safety-net timeout if animationend never fires");
has(pageTransition, "if (reduce) return <>{children}</>", "pageTransition: bare children under reduced motion");
has(layout, "<PageTransition>{children}</PageTransition>", "layout: PageTransition still wraps the page (no layout edit needed)");
has(layout, 'import PageTransition from "@/components/PageTransition"', "layout: PageTransition import intact");

// 3. Sampled-spring enter keyframes: 21 stops, overshoot, exact settle,
//    duration in sync with the machine constant.
const stops = pageTransitionCss.match(/^\s*\d+% \{[^}]*\}/gm) || [];
check("page css: spring enter has 21 sampled stops", stops.length, 21);
check("page css: enter starts at 10px / opacity 0", pageTransitionCss.includes("0% { opacity: 0; transform: translateY(10px); }"), true);
check("page css: spring overshoots (~-0.46px at 55%)", pageTransitionCss.includes("55% { opacity: 0.909; transform: translateY(-0.46px); }"), true);
check("page css: enter settles exactly at 0", pageTransitionCss.includes("100% { opacity: 1; transform: translateY(0); }"), true);
check("page css: enter duration 0.6s matches PAGE_TRANSITION_ENTER_MS", pageTransitionCss.includes("animation: page-enter 0.6s linear both;"), true);
has(pageTransitionCss, "@keyframes page-exit", "page css: fast exit keyframes exist");
check("page css: exit is 0.12s (matches EXIT_MS)", pageTransitionCss.includes("animation: page-exit 0.12s ease-out both;"), true);
has(pageTransitionCss, "@media (prefers-reduced-motion: reduce)", "page css: reduced-motion kill switch");
lacks(stripComments(pageTransition), "AnimatePresence", "pageTransition: no AnimatePresence (layouts do not unmount)");
for (const [label, src] of [["pageTransition", pageTransition], ["machine", machine], ["gallery", gallery], ["categoryMark", categoryMark]] as const) {
  const clean = stripComments(src);
  check(`${label}: no Lenis`, /lenis/i.test(clean), false);
  check(`${label}: no preventDefault`, /preventDefault/.test(clean), false);
  check(`${label}: no wheel listener`, /addEventListener\("wheel"|onWheel/.test(clean), false);
  check(`${label}: no framer-motion initial opacity-0 (never pre-hide by JS)`, /initial=\{\{[^}]*opacity:\s*0/.test(clean), false);
}

// 4. GalleryReveal: cover wipe + thumb rise, visible by default.
check("gallery: component file exists", existsSync(join(root, "src/components/anim/GalleryReveal.tsx")), true);
has(gallery, "export function GalleryReveal", "gallery: exports GalleryReveal");
has(gallery, '"cover" | "thumb"', "gallery: cover + thumb variants");
has(gallery, "threshold: 0.15", "gallery: same IO threshold as Reveal");
has(gallery, 'rootMargin: "0px 0px -60px 0px"', "gallery: same IO rootMargin as Reveal");
has(gallery, "useClientReducedMotion", "gallery: reduced-motion hook");
has(galleryCss, "clip-path: inset(0 0 100% 0)", "gallery css: cover wipes top-to-bottom");
has(galleryCss, "translateY(12px)", "gallery css: thumb rises 12px");
check("gallery css: no scale/zoom (would fight the existing hover zoom)", !/scale\(/.test(galleryCss), true);
has(galleryCss, "@media (prefers-reduced-motion: reduce)", "gallery css: reduced-motion kill switch");
check("gallery css: base classes have no hidden state (visible by default)", !/^\.(cover|thumb)\s*\{[^}]*opacity:\s*0/m.test(galleryCss), true);

// 5. CategoryMark: Lottie decision (a) — SVG/CSS art, no new dep,
//    no proficiency, all 7 real skill categories mapped.
check("categoryMark: component file exists", existsSync(join(root, "src/components/anim/CategoryMark.tsx")), true);
has(categoryMark, "export const CATEGORY_MARK_ICONS", "categoryMark: category → icon map exported");
for (const cat of ["frontend", "uiux", "backend", "database", "ai", "deployment", "tools"]) {
  has(categoryMark, `${cat}:`, `categoryMark: ${cat} mapped`);
}
has(categoryMark, "?? Code2", "categoryMark: unknown slug falls back to Code2");
has(categoryMark, "LOTTIE DECISION", "categoryMark: Lottie decision documented in-file");
has(categoryMark, 'aria-hidden="true"', "categoryMark: decorative (aria-hidden)");
has(categoryMarkCss, "stroke-dashoffset: 128", "categoryMark css: frame draws in from full offset");
has(categoryMarkCss, "@keyframes frame-draw", "categoryMark css: draw keyframes");
has(categoryMarkCss, "@media (prefers-reduced-motion: reduce)", "categoryMark css: reduced-motion kill switch");
check("categoryMark: no proficiency bars or percentages", !/proficiency|percent|level|bar/i.test(stripComments(categoryMark)), true);
check("categoryMark: no lottie import", !/lottie/i.test(stripComments(categoryMark)), true);

// 6. Palette: tokens only in every touched file; no bright orange,
//    no second accent, no mascot.
for (const [label, src] of [["pageTransition css", pageTransitionCss], ["gallery css", galleryCss], ["categoryMark css", categoryMarkCss]] as const) {
  check(`${label}: no bright #FF9F1C`, /#FF9F1C/i.test(src), false);
  check(`${label}: no fox`, /fox|阿狐/i.test(src), false);
}
has(categoryMarkCss, "var(--accent)", "categoryMark css: amber-gold token only");
check("package.json: no lottie-web (decision a — nothing to install)", !pkg.includes("lottie-web"), true);
check("package.json: no ogl (concept-only)", !pkg.includes('"ogl"'), true);
check("package.json: no three.js (folio concept-only)", !pkg.includes("three"), true);

// 7. Restraint gate, OGL assessment, folio concept note.
check("gate: file exists", existsSync(join(root, "src/components/anim/RESTRAINT_GATE.md")), true);
has(gate, "one more animation must earn its place", "gate: the rule stated");
check("gate: 12 numbered checklist items", (gate.match(/^1[0-2]?\. |^[2-9]\. /gm) || []).length, 12);
for (const item of ["Content is visible without JS", "No scroll hijacking", "No new dependency without justification", "Tokens only", "No fake content", "Performance budget", "One effect per surface"]) {
  has(gate, item, `gate: covers "${item}"`);
}
has(gate, "OGL flowmap hero", "gate: records the OGL cut");
has(gate, "Lottie per-category", "gate: records the Lottie refusal");
check("ogl: assessment file exists", existsSync(join(root, "src/components/anim/ogl/ASSESSMENT.md")), true);
has(ogl, "CONCEPT-ONLY", "ogl: concept-only verdict");
has(ogl, "npm install ogl", "ogl: exact dep recorded for a future revisit (not installed)");
has(ogl, "static-frame fallback", "ogl: fallback requirement specified");
check("folio: concept note exists", existsSync(join(root, "../goals/weiyuen-dev-personal-developer-brand-website/animation-v8-worker-d-folio-2025-concept.md")), true);
has(folio, "CONCEPT ONLY", "folio: concept-only status");
has(folio, "ActivityGrid", "folio: transferable ActivityGrid idea specified");
has(folio, "No three.js", "folio: three.js refusal stated");
check("folio: no three.js code in this batch", !/from ["']three["']/.test(machine + pageTransition + gallery + categoryMark), true);

// 8. Integration (coordinator): the three files are now wired to the new
//    components; motion.tsx still is not.
check("SkillsOverview: wired to CategoryMark (coordinator integrated)", read("src/components/home/SkillsOverview.tsx").includes("CategoryMark"), true);
check("FeaturedDeepDive: wired to GalleryReveal (coordinator integrated)", read("src/components/home/FeaturedDeepDive.tsx").includes("GalleryReveal"), true);
check("project detail page: wired to GalleryReveal (coordinator integrated)", read("src/app/[locale]/projects/[slug]/page.tsx").includes("GalleryReveal"), true);
check("motion.tsx: still untouched (no GalleryReveal/CategoryMark)", !read("src/components/motion.tsx").includes("GalleryReveal") && !read("src/components/motion.tsx").includes("CategoryMark"), true);
lacks(read("src/components/home/SkillsOverview.tsx"), "lottie", "SkillsOverview: no lottie");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
