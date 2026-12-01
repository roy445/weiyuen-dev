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
  ],
  philosophy: [
    "我相信，創意不應該停留在想像。",
    "每個專案都源自一個想法，而我希望透過科技與程式，將這些想法轉化為真正有價值的產品。我重視功能、體驗、設計與細節，也不斷嘗試新的技術，突破既有的限制。",
    "我不追求只是完成作品，而是希望每一次開發，都能讓產品更好，也讓自己更進步。",
  ],
  vision: [
    "我希望透過科技，創造更多可能。",
    "持續探索 AI、軟體開發與創新應用，打造真正能被使用、能解決問題，甚至能改變一些事情的產品。",
    "從一個想法開始，透過不斷學習與創作，走向更大的世界。",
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
  bio: ["Hi, I'm Wei.", "loves AI, programming, and creating with technology", "from websites and tools to AI applications", "more than writing code", "a record of my creations, explorations, and growth"],
  philosophy: ["creativity should never stay in the imagination", "products of real value", "function, experience, design, and detail", "makes the product better, and makes me better too"],
  vision: ["create more possibilities through technology", "truly used, that solve real problems", "Starting from one idea, learning and creating all the way"],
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

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
