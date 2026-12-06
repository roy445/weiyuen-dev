// NProgress checks (Worker B, v8, 2026-12-06).
// Run: npx tsx scripts/nprogress-v8.test.ts
//
// Verifies the thin #D9A441 2px trickle bar (rstacruz/nprogress, MIT)
// wired to the Next.js 14 App Router: start on navigation clicks,
// done on pathname/search change, plus the contact-form submit cue
// via startProgress()/doneProgress(). Honest progress only — no
// percentage is ever shown. All OFF under prefers-reduced-motion.
// No new dependency (nprogress ^0.2.0 + @types/nprogress ^0.2.3
// already installed); no global-CSS import (the bar CSS lives in
// the component's own <style> tag because global CSS may only be
// imported from the root layout).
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

const bar = read("src/components/anim/nprogress/NProgressBar.tsx");
const index = read("src/components/anim/nprogress/index.ts");
const pkg = read("package.json");
const clean = stripComments(bar);

// 1. Files exist, exports present.
check("NProgressBar.tsx exists", existsSync(join(root, "src/components/anim/nprogress/NProgressBar.tsx")), true);
check("nprogress/index.ts exists", existsSync(join(root, "src/components/anim/nprogress/index.ts")), true);
has(bar, "export default function NProgressBar", "bar: exports NProgressBar");
has(bar, "export function startProgress", "bar: exports startProgress");
has(bar, "export function doneProgress", "bar: exports doneProgress");
has(index, "export { default as NProgressBar, startProgress, doneProgress }", "index: re-exports all three");

// 2. App Router wiring: usePathname + useSearchParams inside Suspense.
has(bar, "usePathname()", "bar: usePathname for route changes");
has(bar, "useSearchParams()", "bar: useSearchParams for query changes");
has(bar, "<Suspense fallback={null}>", "bar: Suspense boundary around the search-params reader");
has(bar, "NProgress.start()", "bar: starts on navigation");
has(bar, "NProgress.done()", "bar: finishes on route commit");
has(bar, 'showSpinner: false', "bar: spinner disabled in configure");
check("bar: no NProgress.set (never shows a fake percentage)", !clean.includes("NProgress.set("), true);

// 3. Click delegation: only real navigations start the bar.
has(bar, 'closest?.("a")', "bar: click delegation finds the anchor");
has(bar, "url.origin !== window.location.origin", "bar: external links excluded");
has(bar, "anchor.hasAttribute(\"download\")", "bar: downloads excluded");
has(bar, "e.metaKey || e.ctrlKey || e.shiftKey || e.altKey", "bar: new-tab modifier clicks excluded");
has(bar, "href.startsWith(\"#\")", "bar: hash links excluded");
check("bar: same-URL clicks excluded (no stuck bar)", clean.includes("url.pathname === window.location.pathname && url.search === window.location.search"), true);
check("bar: delegation is CAPTURE phase (Link preventDefaults in the bubble path before a document bubble listener runs)", clean.includes('document.addEventListener("click", onClick, true)') && clean.includes('document.removeEventListener("click", onClick, true)'), true);

// 4. Bar styling: amber #D9A441, 2px, fixed top, no spinner CSS,
//    CSS lives in the component (no global-CSS import).
has(bar, 'BAR_COLOR = "#D9A441"', "bar: amber #D9A441 constant");
has(bar, "BAR_HEIGHT_PX = 2", "bar: 2px constant");
has(bar, "position: fixed", "bar css: fixed positioning");
has(bar, "z-index: 80", "bar css: z-index 80 (above sticky nav z-40)");
check("bar css: no spinner rules (spinner is disabled)", !bar.includes("#nprogress .spinner"), true);
lacks(bar, "nprogress/nprogress.css", "bar: does NOT import nprogress.css (global CSS may only come from the root layout)");
check("bar: only #D9A441 appears as a hex colour", (clean.match(/#[0-9A-Fa-f]{3,8}\b/g) || []).every((h) => h.toUpperCase() === "#D9A441"), true);

// 5. Reduced motion: component renders nothing, helpers are no-ops.
has(bar, "if (reduce) return null", "bar: renders nothing under reduced motion");
has(bar, "prefersReducedMotionNow()", "bar: live reduced-motion check in helpers");
check("bar: startProgress bails under reduced motion", /export function startProgress\(\) \{\s*if \(prefersReducedMotionNow\(\)\) return;/.test(bar), true);
check("bar: doneProgress bails under reduced motion", /export function doneProgress\(\) \{\s*if \(prefersReducedMotionNow\(\)\) return;/.test(bar), true);

// 6. No new dependency: nprogress + types were already installed.
check("pkg: nprogress already present (^0.2.0)", pkg.includes('"nprogress":"^0.2.0"'), true);
check("pkg: @types/nprogress already present (^0.2.3)", pkg.includes('"@types/nprogress":"^0.2.3"'), true);

// 7. Standing rules.
check("bar: no Lenis", /lenis/i.test(clean), false);
check("bar: no scroll hijacking", /onWheel|addEventListener\("wheel"|preventDefault/.test(clean), false);
check("bar: no mascot", /fox|阿狐/i.test(clean), false);

// 8. Integration (coordinator): the bar is mounted and the submit cue wired.
check("locale layout: NProgressBar mounted (coordinator integrated)", read("src/app/[locale]/layout.tsx").includes("NProgressBar"), true);
check("ContactForm: startProgress called (coordinator integrated)", read("src/components/ContactForm.tsx").includes("startProgress"), true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
