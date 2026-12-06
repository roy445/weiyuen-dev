// 3D skill keyboard checks (redesign v4, reference #1).
// Run: npx tsx scripts/keyboard.test.ts
//
// The keyboard is built from Wei's 51 real seeded skills only: every
// keycap label maps to a real skill (seed.ts is the source of truth),
// there are no invented skills/stats, no Lenis / WebGL / scroll
// hijacking, a reduced-motion static fallback exists, and the mobile
// layout degrades to a wrapping grid.
import { readFileSync, existsSync } from "fs";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected?: unknown) {
  const ok = expected === undefined ? actual === true : actual === expected;
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

const seed = readFileSync("scripts/seed.ts", "utf8");
const kb = readFileSync("src/components/SkillKeyboard.tsx", "utf8");
const css = readFileSync("src/components/SkillKeyboard.module.css", "utf8");
const page = readFileSync("src/app/[locale]/page.tsx", "utf8");

// 1. Seed: exactly 51 skills, each with a name, an allowed level, and
//    non-empty zh + en descriptions.
const seedBlock = seed.slice(seed.indexOf("const skillSeeds"), seed.indexOf("];", seed.indexOf("const skillSeeds")));
const names = [...seedBlock.matchAll(/name:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
const enNames = [...seedBlock.matchAll(/enName:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
const levels = [...seedBlock.matchAll(/level:\s*"(\w+)"/g)].map((m) => m[1]);
const zhDescs = [...seedBlock.matchAll(/zh:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
const enDescs = [...seedBlock.matchAll(/en:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
check("seed: exactly 51 skills", names.length, 51);
check("seed: 51 levels, all allowed", levels.length === 51 && levels.every((l) => ["using", "learning", "used_in_project", "planned"].includes(l)));
check("seed: 51 zh descriptions, all non-empty", zhDescs.length === 51 && zhDescs.every((d) => d.trim().length > 0));
check("seed: 51 en descriptions, all non-empty", enDescs.length === 51 && enDescs.every((d) => d.trim().length > 0));
check("seed: no duplicate skill names", new Set(names).size, 51);

// 1b. v5 expanded descriptions (2026-12-06): every key readout must
// explain what the skill is — 2+ sentences zh + en, substantive length,
// en plain ASCII (so the /en readout can never leak CJK), and no
// replacement characters anywhere in the block.
const sentencesZh = (d: string) => (d.match(/[。！？]/g) || []).length;
const sentencesEn = (d: string) => (d.match(/\.\s|\.$/g) || []).length;
check("seed: every zh description is 2+ sentences", zhDescs.every((d) => sentencesZh(d) >= 2));
check("seed: every zh description is substantive (>=40 chars)", zhDescs.every((d) => d.length >= 40));
check("seed: every en description is 2+ sentences", enDescs.every((d) => sentencesEn(d) >= 2));
check("seed: every en description is substantive (>=60 chars)", enDescs.every((d) => d.length >= 60));
check("seed: en descriptions contain no CJK", enDescs.every((d) => !/[\u4e00-\u9fff]/.test(d)));
check("seed: en descriptions are plain ASCII", enDescs.every((d) => !/[^\x00-\x7F]/.test(d)));
check("seed: no replacement characters in skill block", !seedBlock.includes("\uFFFD"));
check("seed: AI Auto Failover zh rewritten clean (no mojibake)", seedBlock.includes('zh: "當一個 AI 服務失敗時，自動改用備援模型繼續提供服務的機制。'));
check("seed: planned/learning skills claim no invented experience", !/已在正式專案|已在生產環境|production experience/i.test(seedBlock));

// Canonical key per skill: enName when present, else the name itself.
const canonicalByName = new Map<string, string>();
{
  const entries = seedBlock.split(/\n\s*\{ name:/).slice(1);
  check("seed: 51 skill entries parsed", entries.length, 51);
  for (const e of entries) {
    const n = e.match(/^\s*"((?:[^"\\]|\\.)*)"/)?.[1];
    const en = e.match(/enName:\s*"((?:[^"\\]|\\.)*)"/)?.[1];
    if (n) canonicalByName.set(n, en ?? n);
  }
}
const canonicalKeys = [...canonicalByName.values()];
check("seed: 51 canonical keys", canonicalKeys.length, 51);
check("seed: canonical keys unique", new Set(canonicalKeys).size, 51);

// 2. Keycap labels: the CAP_LABELS map covers every seeded skill and
//    nothing else — no fake skills can appear on a keycap.
const mapBlock = kb.slice(kb.indexOf("const CAP_LABELS"), kb.indexOf("};", kb.indexOf("const CAP_LABELS")));
const labelKeys = [...mapBlock.matchAll(/"((?:[^"\\]|\\.)*)":\s*"/g)].map((m) => m[1]);
const labelValues = [...mapBlock.matchAll(/":\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]);
check("keyboard: CAP_LABELS has 51 entries", labelKeys.length, 51);
check("keyboard: every seeded skill has a cap label", canonicalKeys.every((k) => labelKeys.includes(k)));
check("keyboard: every cap label key is a real skill", labelKeys.every((k) => canonicalKeys.includes(k)));
check("keyboard: cap labels are short (<=10 chars)", labelValues.every((v) => v.length <= 10));
check("keyboard: cap labels are Latin-only (legible, en-safe)", labelValues.every((v) => !/[\u4e00-\u9fff]/.test(v)));

// 3. No forbidden tech: no Lenis, no three.js/WebGL, no wheel hijack.
check("keyboard: no Lenis import", !/from\s+["'][^"']*lenis|require\(\s*["'][^"']*lenis/i.test(kb) && !kb.includes("lenis/dist"));
check("keyboard: no three.js / WebGL", !/three/i.test(kb) && !/webgl/i.test(kb) && !/canvas 3d/i.test(kb));
check("keyboard: no preventDefault on wheel", !kb.includes("preventDefault"));
check("keyboard: no new dependencies (only framer-motion + react)", !kb.includes("from \"three") && !kb.includes("from \"@react-three"));

// 4. Scroll motion is read-only framer-motion; no per-frame React state.
check("keyboard: uses useScroll (read-only)", kb.includes("useScroll"));
check("keyboard: uses useTransform", kb.includes("useTransform"));
check("keyboard: no requestAnimationFrame loop", !kb.includes("requestAnimationFrame"));
check("keyboard: no setInterval animation loop", !kb.includes("setInterval"));

// 5. Reduced-motion fallback exists (SSR-safe, same pattern as motion.tsx).
check("keyboard: matchMedia prefers-reduced-motion", kb.includes('useClientMediaQuery("(prefers-reduced-motion: reduce)")') && kb.includes("window.matchMedia(query)"));
check("keyboard: static fallback branch when reduced", kb.includes("if (reduce || narrow)") && kb.includes("static, flat"));
check("keyboard: narrow viewport (<=640px) goes flat, no tilt", kb.includes('useClientMediaQuery("(max-width: 640px)")') && kb.includes("if (reduce || narrow)"));
check("css: reduced-motion kills key transitions", css.includes("@media (prefers-reduced-motion: reduce)"));
check("keyboard: no useReducedMotion (hydration-unsafe)", !kb.includes("useReducedMotion"));

// 6. Mobile fallback: wrapping grid at <=640px, no horizontal overflow.
check("css: mobile media query present", css.includes("@media (max-width: 640px)"));
check("css: mobile rows wrap", css.includes("flex-wrap: wrap"));
check("css: mobile keys wrap into a grid", /\.key\s*\{[^}]*flex:\s*1 1 30%/.test(css) || css.includes("flex: 1 1 30%"));
check("css: board has a max-width (no overflow)", css.includes("max-width: 920px"));
// v5 fixes (2026-12-06, found by real-browser verification): the 88px
// row-label column clipped "DEPLOYMENT" to "EPLOYMENT", and the
// "OpenRouter" cap wrapped mid-word in its key.
check("css: row label column fits DEPLOYMENT (104px)", /\.rowLabel\s*\{[^}]*flex:\s*0 0 104px/.test(css));
check("css: long key labels never wrap mid-word", /\.keyLong\s*\{[^}]*white-space:\s*nowrap/.test(css));

// 7. Readout uses the real data + honest level labels only.
check("keyboard: readout uses LEVEL_LABEL (no invented levels)", kb.includes("LEVEL_LABEL[locale][selected.level]"));
check("keyboard: no percentage claims", !kb.includes("%"));
check("keyboard: no fox anywhere", !/fox|阿狐/i.test(kb) && !/fox|阿狐/i.test(css));
check("keyboard: no theme UI / data-theme", !kb.includes("data-theme") && !css.includes("data-theme"));
check("keyboard: renders full name + description from props", kb.includes("selected.name") && kb.includes("selected.description"));
check("keyboard: aria-live readout + aria-pressed keys", kb.includes('aria-live="polite"') && kb.includes("aria-pressed"));

// 8. Hero integration: page keeps the v3 hero and renders the keyboard.
check("page: imports SkillKeyboard", page.includes('import SkillKeyboard from "@/components/SkillKeyboard"'));
check("page: renders <SkillKeyboard with all skills", page.includes("<SkillKeyboard skills={skills}"));
check("page: H1 En.DEV kept (brand rename 2026-12-06)", page.includes("En.DEV"));
check("page: old WEIYUEN.DEV brand gone from hero", !page.includes("WEIYUEN.DEV"));
check("page: hero quote kept", page.includes("tagline"));
check("page: keyboard sits inside the hero section", page.indexOf("<SkillKeyboard") > page.indexOf("scrollHint") && page.indexOf("<SkillKeyboard") < page.indexOf("</section>"));

// 9. Component files exist; styles are a CSS Module (globals.css untouched).
check("files: SkillKeyboard.tsx exists", existsSync("src/components/SkillKeyboard.tsx"));
check("files: SkillKeyboard.module.css exists", existsSync("src/components/SkillKeyboard.module.css"));
check("keyboard: imports its CSS Module", kb.includes('from "./SkillKeyboard.module.css"'));
check("keyboard: does not import globals.css", !kb.includes("globals.css"));

// 10. No locale leak: getSkills must return only locale-resolved fields.
//     The raw row carries descriptionZh/categoryZh; spreading ...r would
//     serialize the unselected locale's Chinese into the /en RSC payload
//     (found 2026-12-06: /en carried 673 CJK chars in payload only).
const publicData = readFileSync("src/lib/public-data.ts", "utf8");
const skillsFn = publicData.slice(publicData.indexOf("export async function getSkills"), publicData.indexOf("export async function getServices"));
// Scope the leak checks to the returned object only (the DB select above it
// legitimately reads descriptionZh/categoryZh to resolve the locale).
const returned = skillsFn.slice(skillsFn.indexOf("return rows.map"));
check("getSkills: no ...r spread (locale leak)", !returned.includes("...r"));
check("getSkills: returned object has no raw-locale fields", !returned.includes("descriptionZh:") && !returned.includes("categoryZh:") && !returned.includes("descriptionEn:") && !returned.includes("categoryEn:"));
check("getSkills: returns resolved description + category", returned.includes("description: locale") && returned.includes("category: locale"));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
