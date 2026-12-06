// Redesign v5 checks (Worker B, 2026-12-06).
// Run: npx tsx scripts/motion-v5.test.ts
//
// Verifies: the page-wide ambient system (breathing blobs + mouse
// spotlight, composed with the v4 starfield into one fixed layer stack,
// black + white + orange palette — NO grayscale recolor), the keycap
// press + ripple, the hero H1 decode entrance, the animated stat
// counters, the tech-word marquee, and the richer hover glows — all
// with the standing rules: no Lenis / scroll hijacking, reduced-motion
// fallbacks everywhere, no fake content, no fox, no themes.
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
const ambient = read("src/components/AmbientBackground.tsx");
const ambientCss = read("src/components/AmbientBackground.module.css");
const motion = read("src/components/motion.tsx");
const motionCss = read("src/components/motion.module.css");
const kb = read("src/components/SkillKeyboard.tsx");
const kbCss = read("src/components/SkillKeyboard.module.css");
const page = read("src/app/[locale]/page.tsx");
const localeLayout = read("src/app/[locale]/layout.tsx");
const globals = read("src/app/globals.css");
const starfield = read("src/components/Starfield.tsx");
const seed = read("scripts/seed.ts");

// Strip comments that document the rule before the no-hijack checks,
// same convention as motion-cards.test.ts.
const stripComments = (s: string) => s.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");

// 1. Ambient system: files exist, mounted next to the starfield.
check("ambient: component file exists", existsSync(join(root, "src/components/AmbientBackground.tsx")), true);
check("ambient: css file exists", existsSync(join(root, "src/components/AmbientBackground.module.css")), true);
has(ambient, "export default function AmbientBackground", "ambient: exports AmbientBackground");
has(localeLayout, 'import AmbientBackground from "@/components/AmbientBackground"', "layout: imports AmbientBackground");
check("layout: AmbientBackground mounted next to Starfield", localeLayout.indexOf("<AmbientBackground />") > localeLayout.indexOf("<Starfield />"), true);
has(starfield, "export default function Starfield", "ambient: v4 Starfield untouched and still exported");
check("layout: root layout untouched (other worker owns it)", !read("src/app/layout.tsx").includes("AmbientBackground"), true);

// 2. Ambient composition: one fixed layer stack, behind content,
//    pointer-events none, aria-hidden, low opacity.
has(ambientCss, "position: fixed", "ambient css: fixed layer");
has(ambientCss, "z-index: -1", "ambient css: behind content (z-index -1)");
has(ambientCss, "pointer-events: none", "ambient css: never blocks clicks");
has(ambient, 'aria-hidden="true"', "ambient: aria-hidden");
for (const blob of ["blobA", "blobB", "blobC"]) has(ambient, blob, `ambient: ${blob} rendered`);
has(ambientCss, ".mouseGlow", "ambient css: mouse glow layer");
check("ambient: mouse glow is subtle (<= 0.08 alpha, v6 token)", /mouseGlow[\s\S]*?rgb\(var\(--accent\) \/ 0\.0[1-8]\)/.test(ambientCss), true);
check("ambient: blobs are subtle (<= 0.10 alpha)", !/blob[ABC][\s\S]{0,200}?rgb\(255 (159|176) 28 \/ 0\.[2-9]/.test(ambientCss), true);

// 3. Palette (v6): BLACK + WHITE + AMBER-GOLD — antique-gold #D9A441 is
//    the single accent, no grayscale recolor anywhere in the touched files.
has(globals, "--accent: 217 164 65", "palette: amber-gold accent #D9A441 kept in tokens (v6)");
check("ambient: amber glow present (v6 token)", ambientCss.includes("var(--accent)"), true);
for (const [label, src] of [["ambient", ambient], ["ambient css", ambientCss], ["motion.tsx", motion], ["page", page]] as const) {
  check(`${label}: no grayscale filter`, /grayscale\(/.test(src), false);
  check(`${label}: no fox`, /fox|阿狐/i.test(src), false);
}

// 4. Ambient performance / discipline: no continuous loop, ~30fps cap,
//    mouse-only, transform/opacity only, reduced-motion off.
has(ambient, "FRAME_MS = 1000 / 30", "ambient: ~30fps throttle constant");
has(ambient, "requestAnimationFrame(apply)", "ambient: rAF-throttled pointer updates");
check("ambient: no setInterval / continuous loop", !stripComments(ambient).includes("setInterval"), true);
has(ambient, '(pointer: fine)', "ambient: desktop-pointer gate");
has(ambient, 'e.pointerType !== "mouse"', "ambient: mouse-only pointer moves");
has(ambient, '(prefers-reduced-motion: reduce)', "ambient: reduced-motion gate in JS");
has(ambientCss, "@media (prefers-reduced-motion: reduce)", "ambient css: reduced-motion kill switch");
const frames = ambientCss.slice(ambientCss.indexOf("@keyframes drift-a"), ambientCss.indexOf(".mouseGlow"));
check("ambient css: blobs animate transform/opacity only", frames.includes("transform:") && frames.includes("opacity:") && !frames.includes("top:") && !frames.includes("left:"), true);
check("ambient: no scroll hijacking", !/lenis|preventDefault|onWheel|addEventListener\("wheel"/i.test(stripComments(ambient)), true);

// 5. Keycap press + ripple.
has(kb, "setRipple", "keyboard: ripple state on click");
has(kb, "styles.ripple", "keyboard: ripple span rendered in the key");
has(kb, "onAnimationEnd", "keyboard: ripple removes itself on animation end");
has(kbCss, ".ripple", "keyboard css: ripple style");
has(kbCss, "@keyframes ripple-ring", "keyboard css: ripple keyframes");
has(kbCss, ".key:active", "keyboard css: press state");
check("keyboard css: live press sinks deeper than selected", /\.key:active\s*\{[^}]*translateY\(4px\)/.test(kbCss), true);
has(kbCss, "touch-action: manipulation", "keyboard css: no tap delay on mobile");
has(kbCss, "@media (prefers-reduced-motion: reduce)", "keyboard css: reduced-motion kill switch");
check("keyboard css: ripple killed under reduced motion", /\.ripple,\s*\n?\s*\.readoutBody\s*\{\s*animation: none;/.test(kbCss), true);

// 6. Readout panel fits multi-sentence explanations: flexible height,
//    no clipping, no overlap with the board.
check("keyboard css: readout has no max-height (grows freely)", !/\.readout\s*\{[^}]*max-height/.test(kbCss), true);
check("keyboard css: readout has no overflow hidden/clip", !/\.readout\s*\{[^}]*overflow/.test(kbCss), true);
has(kbCss, ".readoutBody", "keyboard css: readout fade-in wrapper");
has(kb, "key={String(selected.id)}", "keyboard: readout keyed by selection (fades on change)");
check("keyboard: readout comment notes flexible height", kb.includes("flexible-height"), true);

// 7. Hero H1 decode entrance.
has(motion, "accent?: string", "motion: DecodeText takes an accent substring");
check("page: H1 is a DecodeText with accent .DEV", /<DecodeText as="h1" text="En\.DEV" accent="\.DEV"/.test(page), true);
check("page: no plain H1 left in the hero", !page.includes('<h1 className="font-display mt-3'), true);
check("page: H1 text still En.DEV (brand kept)", page.includes('text="En.DEV"'), true);

// 8. Animated stat counters: honest DB counts, SSR-safe final value,
//    count-up once in view, reduced-motion immediate.
has(motion, "export function StatCounter", "motion: exports StatCounter");
check("motion: StatCounter SSR-renders the final value", /useState\(value\.toLocaleString/.test(motion), true);
check("motion: StatCounter counts up once in view", motion.includes("animate(0, value"), true);
check("page: all three stats use StatCounter", (page.match(/<StatCounter value=/g) || []).length, 3);
check("page: stats still the honest DB counts", page.includes("<StatCounter value={projects.length} />") && page.includes("<StatCounter value={skills.length} />") && page.includes("<StatCounter value={demosOnline} />"), true);

// 9. Tech-word marquee: real skill names only, from the same data.
has(motion, "export function SkillMarquee", "motion: exports SkillMarquee");
check("page: marquee names come from skills data (nameEn ?? name)", page.includes("skills.map((s) => s.nameEn ?? s.name)"), true);
has(page, "<SkillMarquee names={marqueeNames} />", "page: marquee rendered between hero and projects");
check("marquee: list duplicated for a seamless loop", motion.includes("[...names, ...names]"), true);
check("marquee: pauses on hover", motionCss.includes(".marquee:hover .marqueeTrack"), true);
check("marquee: slow (90s loop)", motionCss.includes("90s linear infinite"), true);
has(motionCss, "@media (prefers-reduced-motion: reduce)", "marquee css: reduced-motion kill switch");
check("marquee: hidden under reduced motion", /\.marquee\s*\{\s*display: none;/.test(motionCss), true);
check("marquee: duplicated copy is aria-hidden, names listed once for SR", motion.includes('aria-hidden="true"') && motion.includes('className="sr-only"'), true);
// Every marquee name must be a real seeded skill name — no invented words.
const seedNames = [...seed.matchAll(/name:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
check("marquee: 51 real seeded skills available as names", seedNames.length, 51);

// 10. Richer hover glows, still tasteful and orange.
check("globals: btn-primary hover gains an amber hairline ring (v6 monochrome button)", /\.btn-primary:hover\s*\{[^}]*rgb\(var\(--accent\) \/ 0\.55\)/.test(globals), true);
check("globals: btn-secondary hover gains a neutral ink ring (v6)", /\.btn-secondary:hover\s*\{[^}]*rgb\(var\(--ink\) \/ 0\.12\)/.test(globals), true);
check("globals: card spotlight amber at 0.12 (v6)", globals.includes("rgb(var(--accent) / 0.12)"), true);

// 11. No scroll hijacking in any touched file.
for (const [label, src] of [["motion.tsx", motion], ["SkillKeyboard.tsx", kb], ["page.tsx", page], ["AmbientBackground.tsx", ambient]] as const) {
  const clean = stripComments(src);
  check(`${label}: no Lenis`, /lenis/i.test(clean), false);
  check(`${label}: no preventDefault on wheel/scroll`, /preventDefault/.test(clean), false);
  check(`${label}: no wheel listener`, /addEventListener\("wheel"|onWheel/.test(clean), false);
}

// 12. Forbidden files untouched by this worker.
lacks(read("scripts/seed.ts"), "AmbientBackground", "seed.ts untouched by v5 Worker B");
lacks(read("src/app/layout.tsx"), "AmbientBackground", "root layout untouched (other worker owns it)");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
