// Redesign v8 animation batch checks (Worker C, 2026-12-06).
// Run: npx tsx scripts/anim-v8-worker-c.test.ts
//
// Verifies Worker C's items: (5) Framer masked word reveals +
// whileInView section reveals (shadcn-portfolio, Framer parts only —
// NO Lenis); (6) GSAP ScrollTrigger scrub on the Timeline, DrawSVG hero
// underline / dividers, SplitText About headline — SplitText/DrawSVG
// confirmed free in the installed gsap 3.15.1 npm package; (7) anime.js
// v5 SVG draw for the Timeline connector, grid stagger for the keyboard
// cascade, Scroll Observer scroll-synced timelines; (12)
// behan-portfolio GSAP storytelling timeline for Timeline/ActivityGrid.
//
// Standing rules: new files only (no existing file edited), every
// animation OFF under prefers-reduced-motion, no Lenis / scroll
// hijacking / pinning / ScrollSmoother, tokens only (paper #0A0A0C,
// ink #F2EFE9, accent #D9A441), no fake content, no mascot. Shared
// hooks (useClientReducedMotion / useInViewOnce, created by Worker A)
// are reused, not duplicated.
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

const NEW_FILES = [
  "src/components/anim/reveals/MaskedReveal.tsx",
  "src/components/anim/reveals/SectionReveal.tsx",
  "src/components/anim/gsap/TimelineScrub.tsx",
  "src/components/anim/gsap/DrawLine.tsx",
  "src/components/anim/gsap/SplitHeadline.tsx",
  "src/components/anim/gsap/StoryTimeline.tsx",
  "src/components/anim/anime/TimelineConnector.tsx",
  "src/components/anim/anime/KeyboardCascade.tsx",
  "src/components/anim/anime/ScrollSyncDivider.tsx",
];
const src: Record<string, string> = {};
for (const f of NEW_FILES) {
  check(`file exists: ${f}`, existsSync(join(root, f)), true);
  src[f] = existsSync(join(root, f)) ? read(f) : "";
}
const gsapPkg = JSON.parse(read("node_modules/gsap/package.json"));
const animePkg = JSON.parse(read("node_modules/animejs/package.json"));
const animeIndex = read("node_modules/animejs/dist/modules/index.js");

// 1. Installed-package facts (do not assume — read the package).
check("gsap version is 3.15.1", gsapPkg.version, "3.15.1");
check("gsap license is the no-charge standard license", String(gsapPkg.license).includes("no charge"), true);
check("SplitText ships in the free npm package", existsSync(join(root, "node_modules/gsap/SplitText.js")), true);
check("DrawSVG ships in the free npm package", existsSync(join(root, "node_modules/gsap/DrawSVGPlugin.js")), true);
check("ScrollTrigger ships in the free npm package", existsSync(join(root, "node_modules/gsap/ScrollTrigger.js")), true);
check("gsap README states all bonus plugins are 100% FREE", read("node_modules/gsap/README.md").includes("100% FREE"), true);
check("animejs version is 5.0.0 (v5, not v4)", animePkg.version, "5.0.0");
check("animejs license is MIT", animePkg.license, "MIT");
for (const fn of ["animate", "createTimeline", "createDrawable", "createScope", "onScroll", "stagger"]) {
  check(`animejs v5 exports ${fn}`, animeIndex.includes(fn), true);
}
check("animejs v5 createDrawable signature (selector, start, end)", read("node_modules/animejs/dist/modules/svg/drawable.d.ts").includes("createDrawable(selector: TargetsParam, start?: number, end?: number)"), true);
check("animejs v5 stagger supports from: 'center'", read("node_modules/animejs/dist/modules/types/index.d.ts").includes('"center"'), true);
check("animejs v5 onScroll supports sync linking", read("node_modules/animejs/dist/modules/types/index.d.ts").includes("sync?: boolean"), true);

// 2. Exports / props API + shared hooks reused, not duplicated.
check("no duplicate hooks.ts in anim/ (Worker A hooks reused)", existsSync(join(root, "src/components/anim/hooks.ts")), false);
for (const f of NEW_FILES) {
  lacks(src[f], 'from "../hooks"', `${f}: uses shared hooks, not a local duplicate`);
}
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "export function MaskedReveal", "reveals: exports MaskedReveal");
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "accent?: string", "MaskedReveal: accent prop");
has(src["src/components/anim/reveals/SectionReveal.tsx"], "export function SectionReveal", "reveals: exports SectionReveal");
has(src["src/components/anim/gsap/TimelineScrub.tsx"], "export function TimelineScrub", "gsap: exports TimelineScrub");
has(src["src/components/anim/gsap/DrawLine.tsx"], "export function DrawLine", "gsap: exports DrawLine");
has(src["src/components/anim/gsap/SplitHeadline.tsx"], "export function SplitHeadline", "gsap: exports SplitHeadline");
has(src["src/components/anim/gsap/StoryTimeline.tsx"], "export function StoryTimeline", "gsap: exports StoryTimeline");
has(src["src/components/anim/anime/TimelineConnector.tsx"], "export function TimelineConnector", "anime: exports TimelineConnector");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "export function KeyboardCascade", "anime: exports KeyboardCascade");
has(src["src/components/anim/anime/ScrollSyncDivider.tsx"], "export function ScrollSyncDivider", "anime: exports ScrollSyncDivider");

// 3. Correct library APIs used (not v3/v4 tutorials, not guesses).
has(src["src/components/anim/gsap/TimelineScrub.tsx"], "gsap.matchMedia()", "TimelineScrub: gsap.matchMedia");
has(src["src/components/anim/gsap/TimelineScrub.tsx"], "scrub: true", "TimelineScrub: scrub enabled");
has(src["src/components/anim/gsap/TimelineScrub.tsx"], "useGSAP", "TimelineScrub: useGSAP from @gsap/react");
has(src["src/components/anim/gsap/DrawLine.tsx"], "DrawSVGPlugin", "DrawLine: imports DrawSVGPlugin");
has(src["src/components/anim/gsap/DrawLine.tsx"], 'drawSVG: "100%"', "DrawLine: drawSVG 0% -> 100%");
has(src["src/components/anim/gsap/SplitHeadline.tsx"], "new SplitText(el", "SplitHeadline: constructs SplitText");
has(src["src/components/anim/gsap/SplitHeadline.tsx"], "split.revert()", "SplitHeadline: reverts split after intro (plain text returns)");
has(src["src/components/anim/gsap/SplitHeadline.tsx"], 'mask: type === "words" ? "words" : "chars"', "SplitHeadline: masked words/chars");
has(src["src/components/anim/gsap/StoryTimeline.tsx"], "gsap.timeline(", "StoryTimeline: single scrubbed timeline");
has(src["src/components/anim/gsap/StoryTimeline.tsx"], "ol > li", "StoryTimeline: targets Timeline entries");
has(src["src/components/anim/gsap/StoryTimeline.tsx"], "[role='grid'] a", "StoryTimeline: targets ActivityGrid lit cells");
has(src["src/components/anim/anime/TimelineConnector.tsx"], "createDrawable(line, 0, 0)", "TimelineConnector: createDrawable v5 API");
has(src["src/components/anim/anime/TimelineConnector.tsx"], "createTimeline({ autoplay: false })", "TimelineConnector: paused timeline");
has(src["src/components/anim/anime/TimelineConnector.tsx"], "onScroll({ target: wrap, sync: true })", "TimelineConnector: onScroll sync");
has(src["src/components/anim/anime/TimelineConnector.tsx"], "observer.link(tl)", "TimelineConnector: observer links timeline");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "stagger(staggerMs, { from })", "KeyboardCascade: stagger from center");
has(src["src/components/anim/anime/ScrollSyncDivider.tsx"], "animate(drawable,", "ScrollSyncDivider: animates the drawable");
has(src["src/components/anim/anime/ScrollSyncDivider.tsx"], 'draw: "0 1"', "ScrollSyncDivider: draw 0 1");

// 4. Reduced motion: EVERY animation gated.
for (const f of ["src/components/anim/gsap/TimelineScrub.tsx", "src/components/anim/gsap/DrawLine.tsx", "src/components/anim/gsap/SplitHeadline.tsx", "src/components/anim/gsap/StoryTimeline.tsx"]) {
  has(src[f], "(prefers-reduced-motion: no-preference)", `${f}: matchMedia no-preference gate`);
}
for (const f of ["src/components/anim/reveals/MaskedReveal.tsx", "src/components/anim/reveals/SectionReveal.tsx", "src/components/anim/anime/TimelineConnector.tsx", "src/components/anim/anime/KeyboardCascade.tsx", "src/components/anim/anime/ScrollSyncDivider.tsx"]) {
  has(src[f], "useClientReducedMotion", `${f}: reduced-motion hook gate`);
}

// 5. No scroll hijacking, no pinning, no banned libs — in every new file.
for (const f of NEW_FILES) {
  const clean = stripComments(src[f]);
  check(`${f}: no Lenis`, /lenis/i.test(clean), false);
  check(`${f}: no ScrollSmoother`, /ScrollSmoother/i.test(clean), false);
  check(`${f}: no pin`, /\bpin\s*:/.test(clean), false);
  check(`${f}: no preventDefault`, /preventDefault/.test(clean), false);
  check(`${f}: no wheel listener`, /addEventListener\("wheel"|onWheel/.test(clean), false);
}

// 6. Palette: site tokens only — accent #D9A441 via text-accent /
//    bg-accent / stroke-accent; no other accent hex, no bright orange.
for (const f of NEW_FILES) {
  const clean = stripComments(src[f]);
  check(`${f}: no bright-orange #FF9F1C`, clean.includes("#FF9F1C"), false);
  check(`${f}: no fox / mascot`, /fox|阿狐/i.test(clean), false);
}
check("DrawLine: accent via currentColor + text-accent", src["src/components/anim/gsap/DrawLine.tsx"].includes('stroke="currentColor"') && src["src/components/anim/gsap/DrawLine.tsx"].includes("text-accent"), true);
check("ScrollSyncDivider: accent via currentColor + text-accent", src["src/components/anim/anime/ScrollSyncDivider.tsx"].includes('stroke="currentColor"') && src["src/components/anim/anime/ScrollSyncDivider.tsx"].includes("text-accent"), true);
check("TimelineConnector: accent via stroke-accent/fill-paper", src["src/components/anim/anime/TimelineConnector.tsx"].includes("stroke-accent") && src["src/components/anim/anime/TimelineConnector.tsx"].includes("fill-paper"), true);
check("StoryTimeline spine: accent at 0.70", src["src/components/anim/gsap/StoryTimeline.tsx"].includes("bg-accent/70"), true);

// 7. Content safety: full text in the DOM from first paint, no fake
//    content, decorative SVGs aria-hidden, keyboard cascade scoped to
//    buttons inside its own wrapper only.
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "aria-label={text}", "MaskedReveal: aria-label carries full text");
has(src["src/components/anim/gsap/SplitHeadline.tsx"], "{text}", "SplitHeadline: plain text in the DOM");
has(src["src/components/anim/gsap/DrawLine.tsx"], 'aria-hidden="true"', "DrawLine: decorative, aria-hidden");
has(src["src/components/anim/anime/ScrollSyncDivider.tsx"], 'aria-hidden="true"', "ScrollSyncDivider: decorative, aria-hidden");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], 'wrap.querySelectorAll("button")', "KeyboardCascade: scoped to wrapper buttons");

// 8. Integration (coordinator): FeaturedDeepDive, the homepage and the
//    About page now import the new components; Timeline.tsx still does
//    not. Redesign v9, Part 1 (2026-12-07) SUPERSEDES the old "motion.tsx
//    and SkillKeyboard.tsx still untouched" assertion: both now import
//    the shared mobile-detection hook from anim/mobile (the v9 brief
//    requires it — the mobile Reveal branch in motion.tsx and the tap
//    behaviour in SkillKeyboard.tsx). That is the intended v9 wiring,
//    not drift.
for (const f of ["src/components/home/FeaturedDeepDive.tsx", "src/app/[locale]/page.tsx", "src/app/[locale]/about/page.tsx"]) {
  has(read(f), "components/anim", `${f}: wired to anim/ (coordinator integrated)`);
}
for (const f of ["src/components/home/Timeline.tsx"]) {
  lacks(read(f), "components/anim", `${f}: still untouched (no anim import)`);
}
has(read("src/components/motion.tsx"), "anim/mobile/useIsMobile", "motion.tsx: v9 mobile Reveal branch (useIsMobile)");
has(read("src/components/SkillKeyboard.tsx"), "anim/mobile/useIsMobile", "SkillKeyboard.tsx: v9 mobile tap behaviour (useIsMobile)");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
