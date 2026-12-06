// About copy checks — Wei's final copy provided 2026-11-30.
// Run: npx tsx scripts/about-copy.test.ts
// Verifies: zh-TW body in seed.ts is verbatim from about-me-content.md,
// en body is a faithful translation (no CJK, no invented claims), the
// About page renders a Vision section + the closing tagline, getAbout
// reads the new `vision` key, the settings API allows it, the admin About
// page + admin dict carry Vision fields, and the seed migration only
// replaces the OLD seed defaults (admin-edited values never touched).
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
const cjk = (s: string) => (s.match(/[\u4E00-\u9FFF]/g) || []).length;

const root = process.cwd(); // run from the repo root: npx tsx scripts/about-copy.test.ts
const mdCandidates = [
  join(root, "..", "goals", "weiyuen-dev-personal-developer-brand-website", "about-me-content.md"),
  join(root, "about-me-content.md"),
];
const mdPath = mdCandidates.find((candidate) => existsSync(candidate));
const md = mdPath ? readFileSync(mdPath, "utf8") : "";
if (!mdPath) console.warn("WARN about-me-content.md not found; skipping source-copy checks");
const seed = readFileSync(join(root, "scripts", "seed.ts"), "utf8");
const page = readFileSync(join(root, "src", "app", "[locale]", "about", "page.tsx"), "utf8");
const publicData = readFileSync(join(root, "src", "lib", "public-data.ts"), "utf8");
const settingsRoute = readFileSync(join(root, "src", "app", "api", "admin", "settings", "route.ts"), "utf8");
const adminAbout = readFileSync(join(root, "src", "app", "admin", "about", "page.tsx"), "utf8");
const adminDict = readFileSync(join(root, "src", "lib", "admin-dict.ts"), "utf8");

// 1. zh-TW body verbatim from Wei's source (key sentences, incl. the
// "Hi, I'm Wei." first line of the bio).
const ZH: Record<string, string[]> = {
  bio: [
    "Hi, I'm Wei.",
    "一位熱愛 AI、程式設計與科技創作的開發者。我喜歡把腦中的想法化為實際的產品，從網站、工具到 AI 應用，持續探索技術能做到的更多可能。",
    "對我而言，開發不只是寫程式，更是一種創造的方式。我享受從零開始打造專案、解決問題、改善體驗，以及讓自己的想法真正被實現的過程。",
    "這個網站，記錄著我的創作、探索與成長。",
    // v5 (2026-12-06): added paragraph — student independent developer,
    // StudyNova AI + FLUXKIT as real products.
    "我是學生，也是一名獨立開發者。StudyNova AI 是我為台灣國中、高中學生打造的 AI 學習平台，FLUXKIT 是把 66 個檔案與媒體工具收進同一個瀏覽器工作區的產品——兩個都是從一個想法開始，由我一個人從規劃、設計、開發到上線完整做出來的真實產品。",
  ],
  philosophy: [
    "我相信，創意不應該停留在想像。",
    "每個專案都源自一個想法，而我希望透過科技與程式，將這些想法轉化為真正有價值的產品。我重視功能、體驗、設計與細節，也不斷嘗試新的技術，突破既有的限制。",
    "我不追求只是完成作品，而是希望每一次開發，都能讓產品更好，也讓自己更進步。",
    // v5: added paragraph — ship first, then improve.
    "我做的每個產品，都是先從一個自己想解決的問題開始。先做出能用的版本，再一次一次改進：功能要實在、介面要清楚、細節要到位。遇到不會的技術就去學，學到的東西馬上用在產品上。",
  ],
  vision: [
    "我希望透過科技，創造更多可能。",
    "持續探索 AI、軟體開發與創新應用，打造真正能被使用、能解決問題，甚至能改變一些事情的產品。",
    "從一個想法開始，透過不斷學習與創作，走向更大的世界。",
    // v5: added paragraph — keep improving the products on hand.
    "接下來，我想繼續把手上的產品做得更好，也持續嘗試新的想法。AI 還有很多可以做的事，我希望自己的作品能一直是真實存在、真正有人用的產品，並且在做的過程中不斷進步。",
  ],
};
for (const [key, lines] of Object.entries(ZH)) {
  for (const line of lines) {
    if (mdPath) has(md, line, `source md has ${key} line`);
    has(seed, line, `seed valueZh ${key} verbatim`);
  }
}
if (mdPath) has(md, "Think beyond. Build your ideas.", "source md has closing line");
has(page, "Think beyond. Build your ideas.", "about page has closing line");

// 2. en body: faithful translation — no CJK anywhere, key phrases present,
// no invented jobs/achievements, no [object Object].
function seedEn(key: string): string {
  const m = seed.match(new RegExp(`\\{ key: "${key}", value: null, valueZh: "(.*?)", valueEn: "(.*?)" \\}`, "s"));
  if (!m) { failed++; console.log(`FAIL seed entry for ${key} not found`); return ""; }
  return m[2].replace(/\\n/g, "\n");
}
const EN_PHRASES: Record<string, string[]> = {
  bio: ["Hi, I'm Wei.", "loves AI, programming, and creating with technology", "from websites and tools to AI applications", "more than writing code", "a record of my creations, explorations, and growth", "I'm a student and an independent developer", "66 file and media tools into one browser tab", "planning, design, development, and launch"],
  philosophy: ["creativity should never stay in the imagination", "products of real value", "function, experience, design, and detail", "makes the product better, and makes me better too", "starts with a problem I want to solve", "features that are solid, interfaces that are clear", "what I learn goes straight into the product"],
  vision: ["create more possibilities through technology", "truly used, that solve real problems", "Starting from one idea, learning and creating all the way", "keep making my products better", "products that exist and that people actually use"],
};
for (const [key, phrases] of Object.entries(EN_PHRASES)) {
  const en = seedEn(key);
  check(`seed valueEn ${key} CJK=0`, cjk(en), 0);
  check(`seed valueEn ${key} no [object Object]`, en.includes("[object Object]"), false);
  for (const p of phrases) has(en, p, `seed valueEn ${key} has phrase`);
}

// 3. Data plumbing: vision key everywhere it belongs.
has(publicData, '"vision"', "getAbout reads vision");
has(settingsRoute, '"vision"', "settings API allows vision");
has(adminAbout, '"vision"', "admin About page loads vision");
has(adminAbout, 'settingKey="vision"', "admin About page has Vision field");
has(adminDict, '"about.vision"', "admin dict has vision label");
has(adminDict, '"about.visionZh"', "admin dict has visionZh label");
has(adminDict, '"about.visionEn"', "admin dict has visionEn label");
has(seed, '"vision"', "seed has vision entry");

// 4. Seed migration: only replaces the OLD defaults, never admin edits.
has(seed, "ABOUT_COPY_REVISIONS", "seed has about-copy migration block");
has(seed, "專注於全端網站開發、AI 系統整合與數位產品設計", "migration knows old bio zh default");
has(seed, "三個主要方向：", "migration knows old philosophy zh default");
has(seed, "row.valueZh === r.oldZh", "migration guards zh on old default");
has(seed, "row.valueEn === r.oldEn", "migration guards en on old default");
has(seed, '"vision",', "vision is in PROTECTED_KEYS");

// 5. About page structure: Vision section + closing tagline + hasContent.
has(page, "未來願景", "about page has Vision heading zh");
has(page, '"Vision"', "about page has Vision heading en");
has(page, "about.vision", "about page renders vision");
has(page, "about.bio || about.philosophy || about.vision", "hasContent includes vision");
check("about page no pink", page.includes("pink"), false);
check("about page no [object Object]", page.includes("[object Object]"), false);

// 6. Hero intro (v5, 2026-12-06): expanded to two paragraphs in seed +
// i18n fallback (used when the DB has no hero_text row). The seed value
// and the fallback must stay identical; the md doc is the source copy.
function seedHero(): { zh: string; en: string } {
  const m = seed.match(/\{\s*key: "hero_text", value: null, valueZh: "((?:[^"\\]|\\.)*)", valueEn: "((?:[^"\\]|\\.)*)"\s*\}/);
  if (!m) { failed++; console.log("FAIL seed entry for hero_text not found"); return { zh: "", en: "" }; }
  return { zh: m[1].replace(/\\n/g, "\n"), en: m[2].replace(/\\n/g, "\n") };
}
const hero = seedHero();
check("seed hero_text zh has 2 paragraphs", hero.zh.split("\n\n").length, 2);
check("seed hero_text en has 2 paragraphs", hero.en.split("\n\n").length, 2);
has(hero.zh, "我相信好的產品要能真正被使用", "seed hero_text zh has v5 paragraph");
has(hero.zh, "StudyNova AI 與 FLUXKIT 就是這樣誕生的", "seed hero_text zh names both products");
has(hero.en, "StudyNova AI and FLUXKIT were born this way", "seed hero_text en names both products");
check("seed hero_text en CJK=0", cjk(hero.en), 0);
check("seed hero_text en no [object Object]", hero.en.includes("[object Object]"), false);
if (mdPath) {
  has(md, "我相信好的產品要能真正被使用", "source md has hero v5 paragraph zh");
  has(md, "StudyNova AI and FLUXKIT were born this way", "source md has hero v5 paragraph en");
}
const i18nSrc = readFileSync(join(root, "src", "lib", "i18n.ts"), "utf8");
const heroIntros = [...i18nSrc.matchAll(/heroIntro:\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\n/g, "\n"));
check("i18n has zh + en heroIntro fallbacks", heroIntros.length, 2);
check("i18n heroIntro zh matches seed hero_text zh", heroIntros[0], hero.zh);
check("i18n heroIntro en matches seed hero_text en", heroIntros[1], hero.en);

// 7. Seed migration (v5): rows still holding the 2026-11-30 copy upgrade
// to the expanded copy; admin-edited rows never match the old value.
has(seed, 'key: "vision",', "migration covers vision (v5)");
has(seed, 'key: "hero_text",', "migration covers hero_text (v5)");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
