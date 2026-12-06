// Redesign v9, Part 1 checks (mobile animations, 2026-12-07).
// Run: npx tsx scripts/anim-v9-mobile.test.ts
//
// Verifies the mobile-animation batch under src/components/anim/mobile/
// (detection hook, haptics, TapPress, MobileSheet) plus the mobile
// branches wired into the v8 components (Reveal, BlurFade,
// KeyboardCascade, MaskedReveal), the keyboard tap behaviour, the
// hide-on-scroll nav + sheet menu, and the FeaturedDeepDive quick-view
// sheet. Standing rules: no new runtime dependency (framer-motion
// ^11.3.0 already installed covers the Motion patterns), no Lenis /
// scroll hijacking, every animation OFF under prefers-reduced-motion,
// no horizontal overflow at 390px, palette #0A0A0C + #D9A441, no
// mascot, no theme switcher, no fake content. Desktop behaviour stays
// exactly v8 — every mobile branch is gated behind useIsMobile().
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { matchesMobileMedia, matchesTouchMedia, TOUCH_QUERIES, MOBILE_WIDTH_QUERY } from "../src/components/anim/mobile/useIsMobile";
import { hapticPattern, triggerHaptic } from "../src/components/anim/mobile/useHaptics";
import { shouldDismissSheet, SHEET_EASE, SHEET_MAX_DVH } from "../src/components/anim/mobile/sheetMath";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; }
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

const MOB = "src/components/anim/mobile";
const NEW_FILES = [
  `${MOB}/useIsMobile.ts`,
  `${MOB}/useHaptics.ts`,
  `${MOB}/TapPress.tsx`,
  `${MOB}/MobileSheet.tsx`,
  `${MOB}/MobileSheet.module.css`,
  `${MOB}/sheetMath.ts`,
];
const EDITED = [
  "src/components/motion.tsx",
  "src/components/motion.module.css",
  "src/components/anim/magicui/BlurFade.tsx",
  "src/components/anim/anim.module.css",
  "src/components/anim/anime/KeyboardCascade.tsx",
  "src/components/anim/reveals/MaskedReveal.tsx",
  "src/components/SkillKeyboard.tsx",
  "src/components/SkillKeyboard.module.css",
  "src/components/Nav.tsx",
  "src/components/nav.module.css",
  "src/components/home/FeaturedDeepDive.tsx",
  "src/components/ProjectCard.tsx",
  "src/app/[locale]/page.tsx",
];

// 1. Every new file exists.
for (const f of NEW_FILES) check(`${f} exists`, existsSync(join(root, f)), true);
for (const f of EDITED) check(`${f} exists`, existsSync(join(root, f)), true);

const src: Record<string, string> = {};
for (const f of [...NEW_FILES, ...EDITED]) src[f] = read(f);

// 2. Detection hook — pure logic, run directly (no React needed).
//    A stub matchMedia: match(q) is true only for the listed queries.
const stub = (...on: string[]) => (q: string) => on.includes(q);
check("detect: coarse pointer -> touch", matchesTouchMedia(stub("(pointer: coarse)")), true);
check("detect: hover:none -> touch", matchesTouchMedia(stub("(hover: none)")), true);
check("detect: fine pointer + hover -> not touch", matchesTouchMedia(stub("(pointer: fine)", "(hover: hover)")), false);
check("detect: coarse + wide -> mobile", matchesMobileMedia(stub("(pointer: coarse)")), true);
check("detect: hover:none + wide -> mobile", matchesMobileMedia(stub("(hover: none)")), true);
check("detect: narrow fine-pointer window -> mobile", matchesMobileMedia(stub("(max-width: 640px)", "(pointer: fine)", "(hover: hover)")), true);
check("detect: desktop fine pointer, wide -> NOT mobile", matchesMobileMedia(stub("(pointer: fine)", "(hover: hover)")), false);
check("detect: touch queries are the two documented ones", JSON.stringify(TOUCH_QUERIES), JSON.stringify(["(pointer: coarse)", "(hover: none)"]));
check("detect: mobile width query is 640px", MOBILE_WIDTH_QUERY, "(max-width: 640px)");
//    Hook shape: SSR-safe false-first, subscribes to all three queries.
has(src[`${MOB}/useIsMobile.ts`], "useState(false)", "hook: SSR-safe false-first render");
has(src[`${MOB}/useIsMobile.ts`], 'addEventListener("change"', "hook: subscribes to media-query changes");
has(src[`${MOB}/useIsMobile.ts`], 'removeEventListener("change"', "hook: unsubscribes on unmount");
has(src[`${MOB}/useIsMobile.ts`], "export function useIsMobile", "hook: useIsMobile exported");
has(src[`${MOB}/useIsMobile.ts`], "export function useIsTouch", "hook: useIsTouch exported");
has(src[`${MOB}/useIsMobile.ts`], "export function isMobileNow", "hook: live isMobileNow exported");
has(src[`${MOB}/useIsMobile.ts`], "export function isTouchNow", "hook: live isTouchNow exported");
lacks(src[`${MOB}/useIsMobile.ts`], "useReducedMotion", "hook: no framer useReducedMotion (hydration risk)");

// 3. Haptics — pattern map + gates, run directly.
check("haptics: light is 12ms", hapticPattern("light"), 12);
check("haptics: medium is 25ms", hapticPattern("medium"), 25);
check("haptics: heavy is 45ms", hapticPattern("heavy"), 45);
check("haptics: selection is 8ms", hapticPattern("selection"), 8);
check("haptics: success is a short pattern", JSON.stringify(hapticPattern("success")), JSON.stringify([12, 40, 12]));
check("haptics: error is a longer pattern", JSON.stringify(hapticPattern("error")), JSON.stringify([30, 60, 30]));
check("haptics: no navigator in node -> no-op false", triggerHaptic("light"), false);
has(src[`${MOB}/useHaptics.ts`], "prefersReducedMotionNow()", "haptics: OFF under reduced motion (live check)");
has(src[`${MOB}/useHaptics.ts`], "navigator.vibrate", "haptics: Vibration API");
has(src[`${MOB}/useHaptics.ts`], "export function triggerHaptic", "haptics: triggerHaptic exported");
has(src[`${MOB}/useHaptics.ts`], "export function useHaptics", "haptics: useHaptics exported");
//    The web-haptics dependency was refused: no new package for this.
const pkg = read("package.json");
lacks(pkg, "web-haptics", "pkg: no web-haptics dependency (refused — 40-line wrapper, owned)");

// 4. TapPress — mobile-only press feedback, desktop is a fragment.
has(src[`${MOB}/TapPress.tsx`], "whileTap", "TapPress: framer-motion whileTap press");
has(src[`${MOB}/TapPress.tsx`], "scale = 0.97", "TapPress: default press scale 0.97");
has(src[`${MOB}/TapPress.tsx`], "useIsMobile", "TapPress: gated on useIsMobile");
has(src[`${MOB}/TapPress.tsx`], "useClientReducedMotion", "TapPress: reduced-motion gate");
has(src[`${MOB}/TapPress.tsx`], "return <>{children}</>", "TapPress: desktop renders a bare fragment (v8 DOM untouched)");
has(src[`${MOB}/TapPress.tsx`], 'e.pointerType === "touch"', "TapPress: haptic only for touch/pen pointers");
has(src[`${MOB}/TapPress.tsx`], 'trigger(haptic)', "TapPress: fires haptic on pointer-down");

// 5. MobileSheet — dismiss math + wiring, run directly.
check("sheet: dragged 120px down -> dismiss", shouldDismissSheet(120, 100), true);
check("sheet: dragged 50px down slowly -> stays", shouldDismissSheet(50, 100), false);
check("sheet: flicked 600px/s from 50px -> dismiss", shouldDismissSheet(50, 600), true);
check("sheet: untouched -> stays", shouldDismissSheet(0, 0), false);
check("sheet: exactly at the 90px edge -> stays", shouldDismissSheet(90, 100), false);
check("sheet: exactly at the 500px/s edge -> stays", shouldDismissSheet(50, 500), false);
check("sheet: iOS curve is Vaul's cubic-bezier", JSON.stringify(SHEET_EASE), JSON.stringify([0.32, 0.72, 0, 1]));
check("sheet: max height is 85dvh", SHEET_MAX_DVH, 85);
has(src[`${MOB}/MobileSheet.tsx`], 'drag={reduce ? false : "y"}', "sheet: vertical drag (off under reduced motion)");
has(src[`${MOB}/MobileSheet.tsx`], "dragListener={false}", "sheet: drag only from the handle (body scrolls natively)");
has(src[`${MOB}/MobileSheet.tsx`], "dragControls.start(e)", "sheet: handle starts the drag");
has(src[`${MOB}/MobileSheet.tsx`], "AnimatePresence", "sheet: exit animation via AnimatePresence");
has(src[`${MOB}/MobileSheet.tsx`], 'role="dialog"', "sheet: dialog role");
has(src[`${MOB}/MobileSheet.tsx`], 'aria-modal="true"', "sheet: aria-modal");
has(src[`${MOB}/MobileSheet.tsx`], 'e.key === "Escape"', "sheet: Escape closes");
has(src[`${MOB}/MobileSheet.tsx`], 'document.body.style.overflow = "hidden"', "sheet: body scroll lock while open");
has(src[`${MOB}/MobileSheet.tsx`], "useClientReducedMotion", "sheet: reduced-motion gate");
has(src[`${MOB}/MobileSheet.tsx`], "duration: reduce ? 0 : 0.5", "sheet: no slide under reduced motion");
has(src[`${MOB}/MobileSheet.tsx`], "shouldDismissSheet(info.offset.y, info.velocity.y)", "sheet: dismiss rule wired to drag end");
has(src[`${MOB}/MobileSheet.tsx`], "createPortal", "sheet: portaled to document.body (fixed pos inside a transformed Reveal would misplace it)");
has(src[`${MOB}/MobileSheet.tsx`], "document.body", "sheet: portal target is document.body");
has(src[`${MOB}/MobileSheet.tsx`], "focus({ preventScroll: true })", "sheet: focus does not scroll the page (portaled to end of body)");
has(src[`${MOB}/MobileSheet.module.css`], "max-height: 85dvh", "sheet css: max 85dvh (fits 390px)");
has(src[`${MOB}/MobileSheet.module.css`], "left: 0;\n  right: 0;", "sheet css: full-bleed, no fixed width");
has(src[`${MOB}/MobileSheet.module.css`], "env(safe-area-inset-bottom)", "sheet css: iOS safe-area bottom padding");
has(src[`${MOB}/MobileSheet.module.css`], "touch-action: none", "sheet css: handle keeps the vertical pan for dragging");
check("sheet: no Vaul import (refused — hand-built on framer-motion)", stripComments(src[`${MOB}/MobileSheet.tsx`]).includes("vaul"), false);

// 6. Reveal mobile branch (motion.tsx + motion.module.css).
has(src["src/components/motion.tsx"], "useIsMobile", "Reveal: reads useIsMobile");
has(src["src/components/motion.tsx"], "styles.mReveal", "Reveal: mobile class branch");
has(src["src/components/motion.tsx"], "styles.mRevealIn", "Reveal: mobile entrance class");
has(src["src/components/motion.module.css"], "@keyframes rise-in-mobile", "Reveal css: mobile keyframe exists");
check("Reveal css: mobile travel is 36px (vs desktop 28px)", /rise-in-mobile[\s\S]*?translateY\(36px\)/.test(src["src/components/motion.module.css"]), true);
check("Reveal css: mobile entrance adds blur", /rise-in-mobile[\s\S]*?blur\(6px\)/.test(src["src/components/motion.module.css"]), true);
has(src["src/components/motion.module.css"], ".mRevealIn", "Reveal css: reduced-motion kill covers the mobile entrance");
has(src["src/components/motion.tsx"], 'inView ? "reveal in" : "reveal"', "Reveal: desktop path unchanged (v8 CSS classes)");

// 7. BlurFade / KeyboardCascade / MaskedReveal mobile branches.
has(src["src/components/anim/magicui/BlurFade.tsx"], "useIsMobile", "BlurFade: reads useIsMobile");
has(src["src/components/anim/magicui/BlurFade.tsx"], "Math.max(yOffset, 24)", "BlurFade: mobile rise at least 24px (vs desktop 8px)");
has(src["src/components/anim/magicui/BlurFade.tsx"], "Math.max(duration, 650)", "BlurFade: mobile duration at least 650ms");
has(src["src/components/anim/anim.module.css"], "@keyframes anim-fade-up-mobile", "BlurFade css: mobile keyframe exists");
check("BlurFade css: mobile blur is 8px (vs desktop 6px)", /anim-fade-up-mobile[\s\S]*?blur\(8px\)/.test(src["src/components/anim/anim.module.css"]), true);
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "useIsMobile", "KeyboardCascade: reads useIsMobile");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "stagger(staggerMs, { from })", "KeyboardCascade: stagger call unchanged (v8 assertion kept)");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "isMobile ? 26 : staggerMsProp", "KeyboardCascade: mobile stagger 26ms (vs desktop 18ms)");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "isMobile ? 28 : 16", "KeyboardCascade: mobile travel 28px (vs desktop 16px)");
has(src["src/components/anim/anime/KeyboardCascade.tsx"], "isMobile ? 0.9 : 0.94", "KeyboardCascade: mobile start scale 0.90 (vs desktop 0.94)");
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "useIsMobile", "MaskedReveal: reads useIsMobile");
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "isMobile ? 100 : staggerMs", "MaskedReveal: mobile word stagger 100ms (vs desktop 70ms)");
has(src["src/components/anim/reveals/MaskedReveal.tsx"], "isMobile ? 0.8 : 0.7", "MaskedReveal: mobile duration 0.8s (vs desktop 0.7s)");

// 8. SkillKeyboard — tap readout already worked; v9 makes the result visible.
has(src["src/components/SkillKeyboard.tsx"], 'if (isMobile) haptic("light")', "keyboard: light haptic on key tap (mobile only)");
has(src["src/components/SkillKeyboard.tsx"], "scrollIntoView", "keyboard: readout scrolls into view on mobile selection");
has(src["src/components/SkillKeyboard.tsx"], 'block: "nearest"', "keyboard: scroll-into-view only when off-screen (nearest)");
has(src["src/components/SkillKeyboard.tsx"], "readoutRef", "keyboard: readout ref for scroll-into-view");
has(src["src/components/SkillKeyboard.tsx"], "styles.readoutFlash", "keyboard: readout flash class on mobile selection");
has(src["src/components/SkillKeyboard.tsx"], "onClick", "keyboard: tap-to-reveal still wired (verified: onClick sets selection)");
has(src["src/components/SkillKeyboard.module.css"], "@media (pointer: coarse)", "keyboard css: coarse-pointer press strengthening");
check("keyboard css: touch press sinks to scale 0.94", /\.key:active\s*\{[^}]*scale\(0\.94\)/.test(src["src/components/SkillKeyboard.module.css"]), true);
check("keyboard css: touch press adds an amber glow", /\(pointer: coarse\)[\s\S]*?0 0 18px rgb\(var\(--accent\) \/ 0\.35\)/.test(src["src/components/SkillKeyboard.module.css"]), true);
has(src["src/components/SkillKeyboard.module.css"], "@keyframes readout-flash", "keyboard css: readout flash keyframe");
has(src["src/components/SkillKeyboard.module.css"], ".readoutFlash", "keyboard css: readout flash class + reduced-motion kill");

// 9. Nav — hide-on-scroll + sheet menu (mobile only), panel kept.
has(src["src/components/Nav.tsx"], "useIsMobile", "nav: reads useIsMobile");
has(src["src/components/Nav.tsx"], "styles.navHidden", "nav: hide-on-scroll class");
has(src["src/components/Nav.tsx"], "y > 140", "nav: hides only after 140px of scrolling");
has(src["src/components/Nav.tsx"], "styles.hideable", "nav: hide transition class");
has(src["src/components/Nav.tsx"], "<MobileSheet", "nav: mobile menu is a bottom sheet");
has(src["src/components/Nav.tsx"], "open={open && isMobile}", "nav: sheet opens only on mobile");
has(src["src/components/Nav.tsx"], "styles.panelIn", "nav: dropdown panel kept for non-mobile (v8 assertion kept)");
has(src["src/components/Nav.tsx"], "min-h-11 min-w-11", "nav: 44px tap targets kept");
has(src["src/components/nav.module.css"], ".navHidden", "nav css: hidden transform exists");
check("nav css: hidden slides the capsule fully out", /\.navHidden\s*\{\s*transform: translateY\(calc\(-100% - 12px\)\);/.test(src["src/components/nav.module.css"]), true);
check("nav css: capsule entrance fill is backwards, not both (a filled translateY(0) would override .navHidden)", /\.enter\s*\{\s*animation: nav-in[^;]*backwards;/.test(src["src/components/nav.module.css"]), true);
has(src["src/components/nav.module.css"], "@media (prefers-reduced-motion: reduce)", "nav css: reduced-motion kill switch");

// 10. FeaturedDeepDive — mobile quick-view sheet, desktop cover untouched.
has(src["src/components/home/FeaturedDeepDive.tsx"], '"use client"', "deepdive: client component (sheet state)");
has(src["src/components/home/FeaturedDeepDive.tsx"], "useIsMobile", "deepdive: reads useIsMobile");
has(src["src/components/home/FeaturedDeepDive.tsx"], "<MobileSheet", "deepdive: quick-view sheet mounted");
has(src["src/components/home/FeaturedDeepDive.tsx"], 'haptic("medium")', "deepdive: medium haptic on cover tap");
has(src["src/components/home/FeaturedDeepDive.tsx"], "GalleryReveal", "deepdive: GalleryReveal cover kept (v8 assertion kept)");

// 11. ProjectCard + hero CTAs — TapPress wired, desktop untouched.
has(src["src/components/ProjectCard.tsx"], "TapPress", "card: TapPress wrapper");
has(src["src/components/ProjectCard.tsx"], "TiltCard", "card: TiltCard kept (v8 assertion kept)");
has(src["src/components/ProjectCard.tsx"], "Spotlight", "card: Spotlight kept (v8 assertion kept)");
has(src["src/app/[locale]/page.tsx"], "TapPress", "page: hero CTAs wrapped in TapPress");
has(src["src/app/[locale]/page.tsx"], "<TapPress><Magnet>", "page: TapPress outside Magnet (press on mobile, magnet on desktop)");

// 12. No new dependencies — the refused ones stay refused.
for (const dep of ["vaul", "web-haptics", "@use-gesture", "lenis", "react-infinite-scroll-component", "serwist"]) {
  lacks(pkg, dep, `pkg: no ${dep} (refused or owned by Part 2)`);
}
check("pkg: framer-motion still ^11.3.0 (Motion patterns build on it)", pkg.includes('"framer-motion":"^11.3.0"'), true);
check("pkg: no motion package installed instead", !pkg.includes('"motion":'), true);

// 13. No scroll hijacking, no Lenis, no banned libs — in every new and
//    edited file (comments stripped). The sheet's body scroll lock is a
//    modal lock, not a hijack: it sets overflow while open and restores
//    it on close, and never touches wheel/touch handlers.
for (const f of [...NEW_FILES, ...EDITED]) {
  const clean = stripComments(src[f]);
  check(`${f}: no Lenis`, /lenis/i.test(clean), false);
  check(`${f}: no ScrollSmoother`, /ScrollSmoother/i.test(clean), false);
  check(`${f}: no wheel listener`, /addEventListener\("wheel"|onWheel/.test(clean), false);
  check(`${f}: no preventDefault`, /preventDefault/.test(clean), false);
}

// 14. Reduced motion: every new component gates, and the CSS kill
//    switches cover the new keyframes.
for (const f of [`${MOB}/TapPress.tsx`, `${MOB}/MobileSheet.tsx`]) {
  has(src[f], "useClientReducedMotion", `${f}: reduced-motion hook gate`);
}
has(src["src/components/anim/anim.module.css"], ".fadeWrapIn", "anim css: mobile blur-in killed via the shared fadeWrapIn rule");
has(src["src/components/SkillKeyboard.tsx"], "reduce", "keyboard: reduced-motion flag still gates the tilt + scroll");

// 15. Palette / brand / overflow: site tokens only, no mascot, no theme
//     switcher, nothing wider than the viewport in the new CSS.
for (const f of NEW_FILES) {
  const clean = stripComments(src[f]);
  check(`${f}: no bright-orange #FF9F1C`, clean.includes("#FF9F1C"), false);
  check(`${f}: no fox / mascot`, /fox|阿狐/i.test(clean), false);
  check(`${f}: no theme switcher`, /site_theme|theme schedule/i.test(clean), false);
}
check("sheet css: no fixed pixel width over 390px", !/(width:\s*)([4-9]\d\d|\d{4,})px/.test(src[`${MOB}/MobileSheet.module.css`]), true);
check("keyboard css: mobile keys still wrap (no overflow)", src["src/components/SkillKeyboard.module.css"].includes("flex-wrap: wrap"), true);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
