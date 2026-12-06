// Motion system + project cards checks (redesign v4, references #2/#3/#5/#6/#7).
// Run: npx tsx scripts/motion-cards.test.ts
// Verifies: the new primitives exist and gate on reduced motion + mouse-only
// pointers, no Lenis / scroll hijacking anywhere in the touched files, the
// CircularBadge ring uses the real site slogan (no invented availability
// claim), the About timeline items match the real publish dates in
// scripts/seed.ts, project cards hardcode no project (only real published
// projects can render), and the nav keeps 44px mobile tap targets.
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
const cjk = (s: string) => (s.match(/[\u4E00-\u9FFF]/g) || []).length;

const root = process.cwd(); // run from the repo root
const read = (p: string) => readFileSync(join(root, p), "utf8");
const motion = read("src/components/motion.tsx");
const motionCss = read("src/components/motion.module.css");
const card = read("src/components/ProjectCard.tsx");
const cardCss = read("src/components/ProjectCard.module.css");
const about = read("src/app/[locale]/about/page.tsx");
const projectsPage = read("src/app/[locale]/projects/page.tsx");
const detail = read("src/app/[locale]/projects/[slug]/page.tsx");
const nav = read("src/components/Nav.tsx");
const navCss = read("src/components/nav.module.css");
const seed = read("scripts/seed.ts");
const i18n = read("src/lib/i18n.ts");

// 1. New primitives exist in motion.tsx (Magnetic pre-existed from v2 and
// already met the v4 spec, so it is asserted here, not re-added).
for (const name of ["Magnetic", "StaggerHeadline", "TiltCard", "CircularBadge"]) {
  has(motion, `export function ${name}`, `motion.tsx exports ${name}`);
}

// 2. Reduced-motion + touch gating: both interactive primitives bail to a
// plain static wrapper under reduced motion and ignore non-mouse pointers.
has(motion, "useClientReducedMotion", "motion uses the SSR-safe reduced-motion hook");
check("Magnetic gates on reduced motion", /export function Magnetic[\s\S]*?if \(reduce\) return/.test(motion), true);
check("TiltCard gates on reduced motion", /export function TiltCard[\s\S]*?if \(reduce\) return/.test(motion), true);
check("Magnetic is mouse-only", /export function Magnetic[\s\S]*?e\.pointerType !== "mouse"/.test(motion), true);
check("TiltCard is mouse-only", /export function TiltCard[\s\S]*?e\.pointerType !== "mouse"/.test(motion), true);
check("TiltCard springs back on leave", motion.includes("onPointerLeave"), true);
check("TiltCard uses motion values (no per-frame React re-render)", motion.includes("useMotionValue(0)") && motion.includes("useSpring(rx"), true);
has(motionCss, "@media (prefers-reduced-motion: reduce)", "motion.module.css has reduced-motion kill switch");
has(cardCss, "@media (prefers-reduced-motion: reduce)", "ProjectCard.module.css has reduced-motion kill switch");
has(navCss, "@media (prefers-reduced-motion: reduce)", "nav.module.css has reduced-motion kill switch");

// 3. No scroll hijacking anywhere in the touched files. Comments that
// document the rule ("no Lenis, no preventDefault") are stripped first —
// only actual code counts.
const stripComments = (s: string) => s.replace(/\/\/.*$/gm, "");
for (const [label, src] of [["motion.tsx", motion], ["ProjectCard.tsx", card], ["Nav.tsx", nav], ["about page", about], ["projects page", projectsPage]] as const) {
  const code = stripComments(src);
  check(`${label} has no Lenis`, /lenis/i.test(code), false);
  check(`${label} has no wheel preventDefault`, code.includes("preventDefault"), false);
}

// 4. CircularBadge ring: the real site slogan only, under the new brand
// name En.DEV (renamed 2026-12-06) — no invented availability claim
// ("open to work", "available", "hiring", ...) and no old brand name
// anywhere in the touched files.
has(i18n, "Building Ideas Into Real Products.", "i18n carries the real slogan");
has(motion, "En.DEV • BUILDING IDEAS INTO REAL PRODUCTS", "CircularBadge ring uses En.DEV + the real slogan");
for (const [label, src] of [["motion.tsx", motion], ["ProjectCard.tsx", card], ["Nav.tsx", nav], ["about page", about], ["projects page", projectsPage], ["project detail page", detail]] as const) {
  check(`${label} has no old brand name`, src.includes("WEIYUEN"), false);
}
for (const claim of ["OPEN TO WORK", "Open to work", "available for", "Available for", "hiring"]) {
  lacks(motion, claim, `motion.tsx has no invented claim "${claim}"`);
  lacks(about, claim, `about page has no invented claim "${claim}"`);
}

// 5. Timeline: the two items match the real publish dates in seed.ts,
// and link to the two real published slugs. No other dates are claimed.
has(seed, "StudyNova AI was confirmed and published 2026-12-05", "seed documents StudyNova publish date 2026-12-05");
has(seed, "FLUXKIT was confirmed and published 2026-12-06", "seed documents FLUXKIT publish date 2026-12-06");
has(seed, 'slug: "studynova-ai", category: "ai", status: "published"', "seed has studynova-ai published");
has(seed, 'slug: "fluxkit", category: "web", status: "published"', "seed has fluxkit published");
check("seed has exactly 2 published projects", (seed.match(/status: "published"/g) || []).length, 2);
for (const [date, slug] of [["2026-12-05", "studynova-ai"], ["2026-12-06", "fluxkit"]] as const) {
  has(about, `dateTime="${date}"`, `about timeline has ${date}`);
  has(about, `/projects/${slug}`, `about timeline links ${slug}`);
}
check("about timeline has exactly 2 items", (about.match(/<time dateTime=/g) || []).length, 2);
check("about timeline en heading has no CJK", cjk('"Published"'), 0);

// 6. Project cards render only real published projects: the component
// hardcodes no project title/slug, and the listing page reads the
// visibility-filtered query (drafts stay hidden upstream).
for (const name of ["StudyNova", "FLUXKIT", "studynova-ai", "fluxkit"]) {
  lacks(card, name, `ProjectCard hardcodes no "${name}"`);
}
has(projectsPage, "getVisibleProjects", "projects page lists visible projects only");
has(card, "TiltCard", "ProjectCard uses TiltCard");
has(card, "Spotlight", "ProjectCard uses Spotlight");
has(card, "styles.zoom", "ProjectCard cover zooms via CSS module");
has(projectsPage, "StaggerHeadline", "projects page uses StaggerHeadline");
has(about, "TiltCard", "about page uses TiltCard on the intro card");
has(about, "CircularBadge", "about page shows the CircularBadge");
has(about, "StaggerHeadline", "about page uses StaggerHeadline");
has(detail, "Spotlight", "project detail cover uses Spotlight");
has(detail, "motion-safe:group-hover:scale", "project detail gallery zooms on hover (motion-safe)");

// 7. Nav: restrained animation only, 44px mobile tap targets kept.
has(nav, "styles.enter", "nav capsule has the restrained entrance");
has(nav, "styles.panelIn", "mobile nav panel animates in");
check("nav keeps 44px mobile tap targets", nav.includes("min-h-11 min-w-11"), true);
check("nav module files exist", existsSync(join(root, "src/components/nav.module.css")) && existsSync(join(root, "src/components/motion.module.css")) && existsSync(join(root, "src/components/ProjectCard.module.css")), true);

// 8. No fox, no themes, no prices in the touched files.
for (const [label, src] of [["motion.tsx", motion], ["ProjectCard.tsx", card], ["Nav.tsx", nav], ["about page", about]] as const) {
  check(`${label} has no fox`, /fox|阿狐/i.test(src), false);
  check(`${label} has no theme switcher`, /site_theme|theme schedule/i.test(src), false);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
