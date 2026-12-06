// Seed: ONLY real, confirmed defaults. No fake messages, analytics, clients, or stats.
// - 6 project directions Wei named. StudyNova AI published 2026-12-05;
//   FLUXKIT published 2026-12-06 (see the entry below). The other four
//   stay status=draft, NO "completed" claim.
//   FLUXKIT (2026-11-29, verified from Wei's private repo roy445/FLUXKIT):
//   demo URL https://fluxkit.onrender.com (Render, confirmed by Wei),
//   demo_status=online (Wei's call 2026-12-06: the site is running
//   normally now; Render free tier still sleeps after ~15 min idle, and
//   the status is manual — it does not auto-detect. Wei can change it in
//   admin at any time).
//   Tool count re-verified 2026-12-06 from the FLUXKIT working copy
//   (src/lib/tools.ts TOOLS array): 66 unique tools. Image repair /
//   upscale / background-removal / generation now also offer a real AI
//   mode (server-side AI image edit/generate, /api/ai/run) alongside the
//   local-algorithm mode — the portfolio copy says exactly that, with no
//   model or provider names in public copy.
//   github_url stays EMPTY: the repo is private, so a public link would 404
//   for visitors. Wei can add a link later if he makes it public.
//   coverImageUrl = "/fluxkit-cover.jpg": Wei uploaded the JPG to GitHub
//   at public/fluxkit-cover.jpg on 2026-12-06 (commit 749cb59f, blob
//   f009e141…); wired + pushed the same day, then the live SQL
//   (weiyuen-dev-fluxkit-publish-live.sql) runs after the Render deploy.
//   NEVER copy the repo README's seeded demo/admin account passwords anywhere.
// - Skills: Wei's own record (2026-11-29), honest levels only — using /
//   learning / used_in_project / planned (planning & research). No percentages.
// - Positioning: Wei's own "Full-Stack & AI Developer" positioning.
// - site_settings defaults: site name/tagline + the public contact email Wei
//   provided (editable later in /admin/settings → contact_email). GitHub URL
//   left empty (unconfirmed).
// Idempotency: re-running seed never duplicates rows and never overwrites
// admin-edited values (protected keys are only-if-absent; projects/skills
// are skipped when they already exist).
// Run: npm run seed   (requires DATABASE_URL in .env.local)
import "dotenv/config";
import { getDb } from "../src/lib/db";
import { projectCategories, skillCategories, projects, projectTranslations, projectTags, projectTagRelations, skills, siteSettings } from "../src/lib/db/schema";
import { sql, eq } from "drizzle-orm";

const PUBLIC_CONTACT_EMAIL = "r03259468@gmail.com";

// Keys that seed only creates when absent — re-running seed must never
// overwrite an admin-edited value (incl. never flipping site_status back
// to "online" during maintenance).
const PROTECTED_KEYS = new Set([
  "contact_email", "site_status", "status_message_zh", "status_message_en",
  "title", "bio", "philosophy", "vision",
  // Theme keys (`site_theme`, `theme_schedules`, `promo_theme`) were
  // removed 2026-12-06 with the whole theme system (redesign v3) and are
  // no longer seeded. Old rows in a live database are inert.
  // Promo (Admin → Settings can change it; re-seed never overwrites).
  "promo_enabled", "promo_label_zh", "promo_label_en",
  "promo_message_zh", "promo_message_en",
  // Order system (Admin → Settings can change them; re-seed never overwrites).
  "order_link_expiry_days", "order_email_from",
]);

type Tr = {
  title: string; subtitle?: string; summary?: string; background?: string;
  problem?: string; purpose?: string; features?: string; myRole?: string;
  process?: string; outcome?: string;
};
type Draft = {
  slug: string; category: string; status?: "draft" | "published" | "in_development" | "paused" | "archived";
  demoUrl?: string | null; demoStatus?: "online" | "cooling" | "waking" | "offline";
  demoStatusMessageZh?: string; demoStatusMessageEn?: string;
  githubUrl?: string | null; coverImageUrl?: string | null;
  techStack?: string[]; tags?: string[];
  zh: Tr; en: Tr;
};

const FLUXKIT_TECH = ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Drizzle ORM", "FFmpeg.wasm", "Tesseract.js", "pdf-lib", "NextAuth", "Stripe"];

const STUDYNOVA_TECH = ["TypeScript", "React", "Next.js", "Tailwind CSS", "PostgreSQL", "Drizzle ORM", "Redis", "BullMQ"];

async function main() {
  const db = getDb();
  const categories = [
    { slug: "web", nameZh: "Web Development", nameEn: "Web Development" },
    { slug: "ai", nameZh: "AI Projects", nameEn: "AI Projects" },
    { slug: "app", nameZh: "Application Development", nameEn: "Application Development" },
    { slug: "uiux", nameZh: "UI/UX Design", nameEn: "UI/UX Design" },
    { slug: "tools", nameZh: "Developer Tools", nameEn: "Developer Tools" },
    { slug: "experimental", nameZh: "Experimental Projects", nameEn: "Experimental Projects" },
    { slug: "other", nameZh: "Other", nameEn: "Other" },
  ];
  for (const c of categories) {
    await db.insert(projectCategories).values(c).onConflictDoNothing();
  }
  const skillCats = [
    { slug: "frontend", nameZh: "Frontend", nameEn: "Frontend" },
    { slug: "backend", nameZh: "Backend", nameEn: "Backend" },
    { slug: "database", nameZh: "Database", nameEn: "Database" },
    { slug: "ai", nameZh: "AI & API", nameEn: "AI & API" },
    { slug: "uiux", nameZh: "UI/UX", nameEn: "UI/UX" },
    { slug: "deployment", nameZh: "Deployment", nameEn: "Deployment" },
    { slug: "tools", nameZh: "Tools", nameEn: "Tools" },
  ];
  for (const c of skillCats) {
    await db.insert(skillCategories).values(c).onConflictDoNothing();
  }
  const settings: { key: string; value: string | null; valueZh?: string | null; valueEn?: string | null }[] = [
    { key: "site_name", value: "En.DEV" },
    { key: "tagline", value: "Building Ideas Into Real Products." },
    { key: "contact_email", value: PUBLIC_CONTACT_EMAIL },
    { key: "github_url", value: null },
    { key: "default_locale", value: "zh-TW" },
    { key: "display_name", value: "Wei" },
    { key: "hero_text", value: null, valueZh: "你好，我是一名熱愛網站開發、人工智慧及產品設計的學生開發者。我喜歡將自己的想法轉化成真正能使用的產品，持續探索新技術，並透過實際專案累積經驗。\n\n我相信好的產品要能真正被使用：從一個想法開始，經過設計、開發與反覆改進，變成能解決問題的東西。StudyNova AI 與 FLUXKIT 就是這樣誕生的——兩個我獨立開發、已經上線的產品。", valueEn: "Hi, I'm a student developer who loves web development, AI, and product design. I turn my ideas into real, usable products, keep exploring new technologies, and grow through hands-on projects.\n\nI believe a good product has to be truly used: starting from one idea, through design, development, and steady improvement, it becomes something that solves a real problem. StudyNova AI and FLUXKIT were born this way, two products I built independently and shipped live." },
    // Wei's positioning (2026-11-29): Full-Stack & AI Developer.
    { key: "title", value: "Full-Stack & AI Developer", valueZh: "全端網站開發・人工智慧整合", valueEn: "Full-Stack & AI Developer" },
    { key: "bio", value: null, valueZh: "Hi, I'm Wei.\n\n一位熱愛 AI、程式設計與科技創作的開發者。我喜歡把腦中的想法化為實際的產品，從網站、工具到 AI 應用，持續探索技術能做到的更多可能。\n\n對我而言，開發不只是寫程式，更是一種創造的方式。我享受從零開始打造專案、解決問題、改善體驗，以及讓自己的想法真正被實現的過程。\n\n這個網站，記錄著我的創作、探索與成長。\n\n我是學生，也是一名獨立開發者。StudyNova AI 是我為台灣國中、高中學生打造的 AI 學習平台，FLUXKIT 是把 66 個檔案與媒體工具收進同一個瀏覽器工作區的產品——兩個都是從一個想法開始，由我一個人從規劃、設計、開發到上線完整做出來的真實產品。", valueEn: "Hi, I'm Wei.\n\nI'm a developer who loves AI, programming, and creating with technology. I enjoy turning the ideas in my head into real products — from websites and tools to AI applications — and I keep exploring what technology can do.\n\nFor me, development is more than writing code; it's a way to create. I enjoy building projects from scratch, solving problems, improving the experience, and watching my ideas truly come to life.\n\nThis website is a record of my creations, explorations, and growth.\n\nI'm a student and an independent developer. StudyNova AI is an AI learning platform I built for junior and senior high school students in Taiwan, and FLUXKIT is a workspace that brings 66 file and media tools into one browser tab. Both started from a single idea, and I built each one end to end on my own — planning, design, development, and launch — as real products people can actually use." },
    { key: "philosophy", value: null, valueZh: "我相信，創意不應該停留在想像。\n\n每個專案都源自一個想法，而我希望透過科技與程式，將這些想法轉化為真正有價值的產品。我重視功能、體驗、設計與細節，也不斷嘗試新的技術，突破既有的限制。\n\n我不追求只是完成作品，而是希望每一次開發，都能讓產品更好，也讓自己更進步。\n\n我做的每個產品，都是先從一個自己想解決的問題開始。先做出能用的版本，再一次一次改進：功能要實在、介面要清楚、細節要到位。遇到不會的技術就去學，學到的東西馬上用在產品上。", valueEn: "I believe creativity should never stay in the imagination.\n\nEvery project starts with an idea, and I want to use technology and programming to turn those ideas into products of real value. I care about function, experience, design, and detail, and I keep trying new technologies to push past existing limits.\n\nI don't aim to merely finish a work — I hope every build makes the product better, and makes me better too.\n\nEvery product I build starts with a problem I want to solve. I ship a version that works first, then improve it again and again: features that are solid, interfaces that are clear, details that are done right. When I meet a technology I don't know yet, I learn it, and what I learn goes straight into the product." },
    { key: "vision", value: null, valueZh: "我希望透過科技，創造更多可能。\n\n持續探索 AI、軟體開發與創新應用，打造真正能被使用、能解決問題，甚至能改變一些事情的產品。\n\n從一個想法開始，透過不斷學習與創作，走向更大的世界。\n\n接下來，我想繼續把手上的產品做得更好，也持續嘗試新的想法。AI 還有很多可以做的事，我希望自己的作品能一直是真實存在、真正有人用的產品，並且在做的過程中不斷進步。", valueEn: "I hope to create more possibilities through technology.\n\nI'll keep exploring AI, software development, and innovative applications, building products that are truly used, that solve real problems, and that might even change something.\n\nStarting from one idea, learning and creating all the way, toward a bigger world.\n\nNext, I want to keep making my products better, and keep trying new ideas. There is still so much AI can do, and I want my work to stay real, products that exist and that people actually use, while I keep growing through building them." },
    { key: "seo_title", value: "En.DEV — Student Independent Developer" },
    { key: "seo_description", value: "Building Ideas Into Real Products. Student independent developer portfolio." },
    // Manual site status (Admin → Settings can change it; default online).
    { key: "site_status", value: "online" },
    { key: "status_message_zh", value: null },
    { key: "status_message_en", value: null },
    // Promo / announcement banner (Admin → Settings → 優惠公告）: off by
    // default, no price anywhere — the banner only carries a label + message.
    // (Theme tie-in `promo_theme` removed 2026-12-06 with the theme system.)
    { key: "promo_enabled", value: "0" },
    { key: "promo_label_zh", value: null },
    { key: "promo_label_en", value: null },
    { key: "promo_message_zh", value: null },
    { key: "promo_message_en", value: null },
    // Order / commission system (phase 2): invite links live 7 days by
    // default; the sender address is empty by default (ORDER_EMAIL_FROM
    // env wins when set). No prices anywhere.
    { key: "order_link_expiry_days", value: "7" },
    { key: "order_email_from", value: null },
  ];
  for (const s of settings) {
    if (PROTECTED_KEYS.has(s.key)) {
      await db.insert(siteSettings).values({ key: s.key, value: s.value, valueZh: s.valueZh ?? null, valueEn: s.valueEn ?? null }).onConflictDoNothing();
      continue;
    }
    await db.insert(siteSettings).values({ key: s.key, value: s.value, valueZh: s.valueZh ?? null, valueEn: s.valueEn ?? null })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value: s.value, updatedAt: sql`now()` } });
  }
  // About copy revision (2026-11-30, Wei's final copy): the old bio /
  // philosophy seed defaults are replaced by the new copy ONLY where the
  // stored value still equals the old default. Admin-edited values are
  // never touched. `vision` is a new key, inserted only-if-absent above.
  // v5 (2026-12-06): the same guard upgrades rows that still hold the
  // 2026-11-30 copy (incl. `vision` and the `hero_text` intro) to the
  // expanded copy. Rows Wei edited in admin never match the old value,
  // so they are never touched. Skills can NOT be migrated this way —
  // the skill loop skips existing rows entirely — so expanded skill
  // descriptions reach a live DB only through the v5 live SQL file.
  const ABOUT_COPY_REVISIONS: { key: "bio" | "philosophy" | "vision" | "hero_text"; oldZh: string; oldEn: string }[] = [
    {
      key: "bio",
      oldZh: "專注於全端網站開發、AI 系統整合與數位產品設計，具備從產品構想、介面設計、前後端架構、資料庫規劃到雲端部署的專案開發經驗。",
      oldEn: "Focused on full-stack web development, AI system integration, and digital product design — with hands-on experience from product idea, interface design, frontend/backend architecture, and database planning through to cloud deployment.",
    },
    {
      key: "philosophy",
      oldZh: "三個主要方向：\n1. Full-Stack Development：從前端介面到後端、資料庫及部署。\n2. AI Engineering & Integration：多模型 API 串接、本地 AI、AI 功能整合。\n3. Product Development：獨立規劃產品、設計 UI/UX、建立完整網站服務。",
      oldEn: "Three main directions:\n1. Full-Stack Development: from frontend interface to backend, database, and deployment.\n2. AI Engineering & Integration: multi-model API integration, local AI, and AI feature integration.\n3. Product Development: independently planning products, designing UI/UX, and building complete web services.",
    },
    {
      // v5: upgrade the 2026-11-30 bio to the expanded copy (adds the
      // student independent developer + StudyNova AI / FLUXKIT paragraph).
      key: "bio",
      oldZh: "Hi, I'm Wei.\n\n一位熱愛 AI、程式設計與科技創作的開發者。我喜歡把腦中的想法化為實際的產品，從網站、工具到 AI 應用，持續探索技術能做到的更多可能。\n\n對我而言，開發不只是寫程式，更是一種創造的方式。我享受從零開始打造專案、解決問題、改善體驗，以及讓自己的想法真正被實現的過程。\n\n這個網站，記錄著我的創作、探索與成長。",
      oldEn: "Hi, I'm Wei.\n\nI'm a developer who loves AI, programming, and creating with technology. I enjoy turning the ideas in my head into real products — from websites and tools to AI applications — and I keep exploring what technology can do.\n\nFor me, development is more than writing code; it's a way to create. I enjoy building projects from scratch, solving problems, improving the experience, and watching my ideas truly come to life.\n\nThis website is a record of my creations, explorations, and growth.",
    },
    {
      // v5: upgrade the 2026-11-30 philosophy to the expanded copy (adds
      // the ship-first-then-improve paragraph).
      key: "philosophy",
      oldZh: "我相信，創意不應該停留在想像。\n\n每個專案都源自一個想法，而我希望透過科技與程式，將這些想法轉化為真正有價值的產品。我重視功能、體驗、設計與細節，也不斷嘗試新的技術，突破既有的限制。\n\n我不追求只是完成作品，而是希望每一次開發，都能讓產品更好，也讓自己更進步。",
      oldEn: "I believe creativity should never stay in the imagination.\n\nEvery project starts with an idea, and I want to use technology and programming to turn those ideas into products of real value. I care about function, experience, design, and detail, and I keep trying new technologies to push past existing limits.\n\nI don't aim to merely finish a work — I hope every build makes the product better, and makes me better too.",
    },
    {
      // v5: upgrade the 2026-11-30 vision to the expanded copy.
      key: "vision",
      oldZh: "我希望透過科技，創造更多可能。\n\n持續探索 AI、軟體開發與創新應用，打造真正能被使用、能解決問題，甚至能改變一些事情的產品。\n\n從一個想法開始，透過不斷學習與創作，走向更大的世界。",
      oldEn: "I hope to create more possibilities through technology.\n\nI'll keep exploring AI, software development, and innovative applications, building products that are truly used, that solve real problems, and that might even change something.\n\nStarting from one idea, learning and creating all the way, toward a bigger world.",
    },
    {
      // v5: upgrade the 2026-11-30 hero intro to the expanded copy.
      // hero_text is NOT in PROTECTED_KEYS, but the settings upsert only
      // updates `value` on conflict — never valueZh/valueEn — so without
      // this revision a re-seed would never change the stored intro.
      key: "hero_text",
      oldZh: "你好，我是一名熱愛網站開發、人工智慧及產品設計的學生開發者。我喜歡將自己的想法轉化成真正能使用的產品，持續探索新技術，並透過實際專案累積經驗。",
      oldEn: "Hi, I'm a student developer who loves web development, AI, and product design. I turn my ideas into real, usable products, keep exploring new technologies, and grow through hands-on projects.",
    },
  ];
  const aboutNew = new Map(settings.filter((s) => s.key === "bio" || s.key === "philosophy" || s.key === "vision" || s.key === "hero_text").map((s) => [s.key, s]));
  for (const r of ABOUT_COPY_REVISIONS) {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, r.key)).limit(1);
    if (!row) continue;
    const next = aboutNew.get(r.key);
    if (!next) continue;
    if (row.valueZh === r.oldZh && next.valueZh) {
      await db.update(siteSettings).set({ valueZh: next.valueZh, updatedAt: sql`now()` }).where(eq(siteSettings.key, r.key));
    }
    if (row.valueEn === r.oldEn && next.valueEn) {
      await db.update(siteSettings).set({ valueEn: next.valueEn, updatedAt: sql`now()` }).where(eq(siteSettings.key, r.key));
    }
  }
  // Projects — StudyNova AI was confirmed and published 2026-12-05 and
  // FLUXKIT was confirmed and published 2026-12-06 (see the entries
  // below); the other four original directions stay minimal (title +
  // summary only) until Wei confirms them.
  const drafts: Draft[] = [
    // StudyNova AI — published 2026-12-05 at Wei's confirmation. All content
    // below is from the repo roy445/StudyNova README (read 2026-12-05).
    // Demo https://study-nova-psi.vercel.app (Vercel, verified live) and
    // GitHub https://github.com/roy445/StudyNova were both provided/confirmed
    // by Wei. demo_status is "online": Vercel is always-on, no warm-up note.
    // Do NOT claim version v1.2.0 (live env version unconfirmed) and do NOT
    // present Nova Pro self-purchase as available (README: currently closed).
    // Cover (2026-12-05, Wei's own screenshot): Wei sent the exact file
    // himself (media_library/image-284aa77d.png, 1356x607 — wider than
    // 1200:630, so uniform resize to 1200x537 + padding in the sampled
    // page-bg color (3,18,34) to 1200x630; no crop, no stretch, content
    // untouched). Wei uploaded it himself via GitHub web on 2026-12-06
    // (commit c3ff0654 "Add files via upload") to public/studynova-cover.jpg
    // (blob c605db9e…, byte-identical to the local file) — NOT
    // public/projects/studynova-cover.jpg, so coverImageUrl is
    // "/studynova-cover.jpg". Do NOT ask him to move it.
    {
      slug: "studynova-ai", category: "ai", status: "published",
      demoUrl: "https://study-nova-psi.vercel.app", demoStatus: "online",
      githubUrl: "https://github.com/roy445/StudyNova",
      coverImageUrl: "/studynova-cover.jpg",
      techStack: STUDYNOVA_TECH, tags: STUDYNOVA_TECH,
      zh: {
        title: "StudyNova AI",
        subtitle: "專為台灣國中／高中學生打造的 AI 學習平台",
        summary: "AI 讀書計畫、成績分析、教材 OCR、AI 出題、錯題本、單字、錄音評分與每週小考，全部寫入真實資料庫的全端學習平台。",
        background: "StudyNova AI 是我為台灣國中／高中學生打造的全端學習平台：AI 學習平台、個人學習管理、成績分析、教材分析、OCR、錯題、測驗、錄音分析、每週小考、社交分享、Novi AI 助理、Nova 養成與管理功能，全部整合在同一個產品裡。所有資料都真實寫入 PostgreSQL，經過伺服器驗證、授權、交易與稽核。",
        problem: "讀書常常要開好幾個不同的工具：查單字、做筆記、找題目、記錯題、算成績，資料散在各處，複習也沒有系統。",
        purpose: "做一個真正能每天用的讀書平台：從讀書計畫、教材、測驗到錯題與小考都在同一個地方，AI 幫忙整理重點、出題與分析，讓學習更聰明、進步看得見。",
        features: "AI 讀書計畫、專注計時器、每日任務與連續天數；成績登錄（段考／小考／模擬考／作業／平時）與 AI 成績分析、目標分數與考試倒數；教材上傳（PDF／TXT／圖片）與 AI 重點、單字、句子、筆記；OCR 多圖上傳、排序、旋轉、裁切、螢光筆框選、AI OCR 與 8 種 AI 轉換；AI 出題（6 種題型、5 種難度）、自動計分與錯題自動建檔；錯題本（錯誤次數、複習次數、熟練度、間隔複習、AI 更簡單解法）；單字／句子（單字卡、中英互測、拼寫、限時挑戰、TTS 朗讀）；錄音分析（AI 逐字稿、流暢度、正確度、完整度、語速評分、漏字偵測）；每週小考（考卷／答案分開上傳、AI OCR 與題答配對、確認後才發布）；社交（NOVA ID 好友、讀書房共同計時、分享卡）；Nova 點數、XP、成就、Novi 五級養成與商店；管理功能（使用者、公告、活動、優惠碼、題庫匯入、AI 健康、稽核紀錄）。",
        myRole: "獨立開發者：產品規劃、前端、後端、資料庫、AI 串接與部署全部自己完成。",
        process: "Next.js（App Router）+ TypeScript + Tailwind CSS 4 前端；PostgreSQL + Drizzle ORM（80+ 資料表）；Redis + BullMQ 佇列（未設定時自動改用 PostgreSQL 佇列）；檔案以 S3 相容儲存、私有存取；AI 以多模型備援串接；部署在 Vercel。",
        outcome: "已完成 AI 學習平台、成績分析、教材 OCR、AI 出題、錯題本、單字、錄音分析、每週小考、社交、Nova 點數與管理功能，並上線於 Vercel。已知限制：Nova Pro 目前關閉自行購買；部分功能需先完成設定（如 AI Provider 金鑰、推播金鑰）才能完整使用。",
      },
      en: {
        title: "StudyNova AI",
        subtitle: "An AI learning platform built for junior and senior high school students in Taiwan",
        summary: "AI study plans, grade analysis, material OCR, AI-generated quizzes, a wrong-question book, vocabulary, voice scoring, and weekly quizzes — a full-stack learning platform backed by a real database.",
        background: "StudyNova AI is a full-stack learning platform I built for junior and senior high school students in Taiwan: an AI learning platform, personal study management, grade analysis, material analysis, OCR, wrong questions, quizzes, voice analysis, weekly quizzes, social sharing, the Novi AI assistant, Nova progression, and management features — all in one product. All data is written to a real PostgreSQL database, verified server-side, with authorization, transactions, and auditing.",
        problem: "Studying usually means juggling several different tools: looking up vocabulary, taking notes, finding questions, tracking wrong answers, and calculating grades — data scattered everywhere, and review with no system.",
        purpose: "To build a study platform you can actually use every day: study plans, materials, quizzes, wrong questions, and weekly quizzes in one place, with AI organizing key points, generating questions, and analyzing progress — so learning is smarter and progress is visible.",
        features: "AI study plans, a focus timer, daily tasks, and streaks; grade logging (midterms, quizzes, mock exams, homework, daily grades) with AI grade analysis, target scores, and exam countdowns; material uploads (PDF/TXT/images) with AI key points, vocabulary, sentences, and notes; OCR with multi-image upload, ordering, rotation, cropping, highlighter selection, AI OCR, and 8 AI conversions; AI-generated quizzes (6 question types, 5 difficulty levels), auto-grading, and automatic wrong-question records; a wrong-question book (error counts, review counts, mastery, spaced review, simpler AI explanations); vocabulary and sentences (flashcards, zh-en quizzes, spelling, timed challenges, TTS reading); voice analysis (AI transcripts, fluency, accuracy, completeness, and speed scores, missed-word detection); weekly quizzes (separate question/answer uploads, AI OCR with question-answer matching, published only after review); social features (NOVA ID friends, shared study rooms, share cards); Nova points, XP, achievements, five-level Novi progression, and a shop; management features (users, announcements, events, promo codes, question-bank import, AI health, audit logs).",
        myRole: "Sole independent developer: product planning, frontend, backend, database, AI integration, and deployment — all by me.",
        process: "Next.js (App Router) + TypeScript + Tailwind CSS 4 frontend; PostgreSQL + Drizzle ORM (80+ tables); Redis + BullMQ queue (falls back to a PostgreSQL queue when not configured); files on S3-compatible storage with private access; AI connected with a multi-model fallback; deployed on Vercel.",
        outcome: "Shipped the AI learning platform, grade analysis, material OCR, AI quizzes, wrong-question book, vocabulary, voice analysis, weekly quizzes, social features, Nova points, and management features, live on Vercel. Known limits: Nova Pro self-purchase is currently closed; some features need setup first (such as AI provider keys and push keys) to work fully.",
      },
    },
    { slug: "joinjoy", category: "web", zh: { title: "JoinJoy", summary: "社群活動規劃平台（方向確認中，內容待補）。" }, en: { title: "JoinJoy", summary: "Community event planning platform (details to be confirmed)." } },
    { slug: "voxline", category: "app", zh: { title: "Voxline", summary: "應用程式與字幕相關專案（方向確認中，內容待補）。" }, en: { title: "Voxline", summary: "App / subtitle-related project (details to be confirmed)." } },
    { slug: "dear-future-me", category: "web", zh: { title: "Dear Future Me", summary: "時光膠囊網站（方向確認中，內容待補）。" }, en: { title: "Dear Future Me", summary: "Time-capsule website (details to be confirmed)." } },
    { slug: "hairipoter", category: "ai", zh: { title: "HAIRIPOTER", summary: "AI 髮型分析產品構想（方向確認中，內容待補）。" }, en: { title: "HAIRIPOTER", summary: "AI hairstyle analysis concept (details to be confirmed)." } },
    // FLUXKIT — published 2026-12-06 at Wei's confirmation. All content
    // below is from Wei's private repo roy445/FLUXKIT (README +
    // package.json + src tree, read 2026-11-29; tool count + AI modes
    // re-verified 2026-12-06 from src/lib/tools.ts + src/app/api/ai/run:
    // 66 unique tools; image repair / upscale / background-removal /
    // generation offer a real server-side AI mode as well as the local
    // mode — public copy below says exactly that, no model/provider names).
    // Wei provided https://fluxkit.onrender.com (Render, matching the
    // README's deployment). demo_status is "online" at Wei's call
    // 2026-12-06 (the site is running normally now); the status is manual
    // and Wei can change it in Admin → Projects at any time.
    // github_url stays empty: the repo is private, a public link would 404.
    // coverImageUrl = "/fluxkit-cover.jpg": Wei's upload (2026-12-06,
    // commit 749cb59f, blob f009e141…) — a real screenshot of the FLUXKIT
    // homepage, 1200x630. The live SQL sets the same path after deploy.
    {
      slug: "fluxkit", category: "web", status: "published",
      demoUrl: "https://fluxkit.onrender.com", demoStatus: "online",
      coverImageUrl: "/fluxkit-cover.jpg",
      techStack: FLUXKIT_TECH, tags: FLUXKIT_TECH,
      zh: {
        title: "FLUXKIT",
        subtitle: "All-in-One File & Media Studio — 什麼都有，一個強大的工作區",
        summary: "瀏覽器端一次搞定圖片、影片、音訊、PDF、OCR 與文件的 66 個工具工作區，附會員、點數與管理功能。",
        background: "FLUXKIT 是我獨立開發的 all-in-one 檔案與媒體工作區：把散落在不同網站的圖片、影片、PDF、OCR 與文件工具收進同一個產品，多數檔案處理直接在瀏覽器完成，不用上傳到伺服器；圖片修復、放大、去背與生成另有 AI 模式可選。",
        problem: "處理圖片、影片或 PDF 常常要開好幾個不同網站，功能零散，還要把檔案傳到別人的伺服器。",
        purpose: "做一個什麼都有的工作區：打開瀏覽器就能處理檔案，同時有會員、點數與管理功能，讓它成為真正能用的產品，而不只是工具集合。",
        features: "66 個工具：圖片（Canvas 2D、EXIF、修復、去背、AI 生成；修復／放大／去背另有 AI 模式）、影片／音訊（FFmpeg.wasm、字幕、浮水印）、PDF（重排、壓縮、轉圖、標註、簽名、OCR）、OCR（繁中／英文）、文件（DOCX／PPTX 轉 PDF）、檔案（壓縮、SHA-256）；會員、點數、任務、預設、回饋、通知、公告、管理功能；Basic／Pro 雙模式（Stripe 付費）。",
        myRole: "獨立開發者：產品規劃、前端、後端、資料庫與部署全部自己完成。",
        process: "Next.js（App Router）+ TypeScript + Tailwind CSS 4 前端；PostgreSQL + Drizzle ORM；NextAuth 會員驗證；Stripe 付費；處理引擎多數在瀏覽器端（FFmpeg.wasm、pdf-lib、pdf.js、Tesseract.js、SheetJS、JSZip），圖片 AI 模式走伺服器端 AI；部署在 Supabase（資料庫）+ Render（Node 服務）。",
        outcome: "已完成 66 個工具、會員／點數／任務／預設／回饋／通知／公告／管理功能與 Basic／Pro 雙模式。已知限制：影片／音訊轉檔需 FFmpeg.wasm CDN（無網路無法使用）；PDF OCR 僅支援繁中／英文；圖片放大／修復同時提供本機演算法與 AI 模式，AI 模式由 AI 生成式模型重繪細節，細節為 AI 生成、非無損還原；DOCX／PPTX 轉換僅支援文字／表格／圖片，無法 100% 還原排版；大檔案受裝置記憶體限制。",
      },
      en: {
        title: "FLUXKIT",
        subtitle: "All-in-One File & Media Studio — Everything You Need. One Powerful Workspace.",
        summary: "A 66-tool workspace for images, video, audio, PDF, OCR, and documents — processed right in the browser, with membership, credits, and management features.",
        background: "FLUXKIT is an all-in-one file & media workspace I built independently: it gathers image, video, PDF, OCR, and document tools that are usually scattered across different sites into one product. Most processing happens directly in the browser — nothing is uploaded to a server — while image repair, upscale, background removal, and generation also offer an AI mode.",
        problem: "Working with images, videos, or PDFs usually means opening several different websites, with scattered features — and uploading your files to someone else's server.",
        purpose: "To build one workspace that has everything: open the browser and get work done, with membership, credits, and management features, so it is a real usable product — not just a collection of tools.",
        features: "66 tools: images (Canvas 2D, EXIF, repair, background removal, AI generation; repair/upscale/background removal also have an AI mode), video/audio (FFmpeg.wasm, subtitles, watermarks), PDF (reorder, compress, to-image, annotate, sign, OCR), OCR (zh-TW/en), documents (DOCX/PPTX to PDF), files (compression, SHA-256); membership, credits, tasks, presets, feedback, notifications, announcements, and management features; Basic/Pro modes with Stripe payments.",
        myRole: "Sole independent developer: product planning, frontend, backend, database, and deployment — all by me.",
        process: "Next.js (App Router) + TypeScript + Tailwind CSS 4 frontend; PostgreSQL + Drizzle ORM; NextAuth for membership; Stripe payments; most processing engines run in the browser (FFmpeg.wasm, pdf-lib, pdf.js, Tesseract.js, SheetJS, JSZip), while the image AI modes run server-side; deployed on Supabase (database) + Render (Node service).",
        outcome: "Shipped 66 tools, membership/credits/tasks/presets/feedback/notifications/announcements/management features, and Basic/Pro modes. Known limits: video/audio conversion needs the FFmpeg.wasm CDN (no offline use); PDF OCR supports zh-TW/en only; image upscale/repair offer both a local-algorithm mode and an AI mode — the AI mode redraws details with a generative AI model, so details are AI-generated, not a lossless restoration; DOCX/PPTX conversion covers text/tables/images only, not 100% layout; large files are limited by device memory.",
      },
    },
  ];
  for (const d of drafts) {
    const [cat] = await db.select().from(projectCategories).where(sql`${projectCategories.slug} = ${d.category}`).limit(1);
    const [p] = await db.insert(projects).values({
      slug: d.slug, categoryId: cat?.id ?? null, status: d.status ?? "draft", featured: false, showOnHome: false,
      demoUrl: d.demoUrl ?? null, demoStatus: d.demoStatus ?? "online",
      demoStatusMessageZh: d.demoStatusMessageZh ?? null, demoStatusMessageEn: d.demoStatusMessageEn ?? null,
      githubUrl: d.githubUrl ?? null, coverImageUrl: d.coverImageUrl ?? null, videoUrl: null, techStack: d.techStack ?? [],
    }).onConflictDoNothing().returning({ id: projects.id });
    if (!p) continue;
    const tr = (locale: "zh-TW" | "en", t: Tr) => ({
      projectId: p.id, locale, title: t.title,
      subtitle: t.subtitle ?? null, summary: t.summary ?? null, background: t.background ?? null,
      problem: t.problem ?? null, purpose: t.purpose ?? null, features: t.features ?? null,
      myRole: t.myRole ?? null, process: t.process ?? null, outcome: t.outcome ?? null,
    });
    await db.insert(projectTranslations).values([tr("zh-TW", d.zh), tr("en", d.en)]);
    if (d.tags) {
      for (const raw of d.tags) {
        const name = raw.trim(); if (!name) continue;
        const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-") || "tag";
        const [tag] = await db.insert(projectTags).values({ slug, name }).onConflictDoNothing().returning({ id: projectTags.id });
        const id = tag?.id ?? (await db.select({ id: projectTags.id }).from(projectTags).where(eq(projectTags.slug, slug)).limit(1))[0]?.id;
        if (id) await db.insert(projectTagRelations).values({ projectId: p.id, tagId: id }).onConflictDoNothing();
      }
    }
  }
  // Skills — Wei's own record (2026-11-29). Honest levels only, no percentages.
  // "planned" = 規劃與研究：explored/planned in StudyNova/FLUXKIT, not yet
  // independently implemented (Prisma, Redis). Everything else follows the
  // record's stated experience (real project / hands-on + planning / learning).
  type SkillSeed = { name: string; enName?: string; cat: string; level: "using" | "learning" | "used_in_project" | "planned"; zh: string; en: string };
  const skillSeeds: SkillSeed[] = [
    // Frontend — 實際專案經驗
    { name: "HTML", cat: "frontend", level: "using", zh: "建立網頁結構的標記語言，定義標題、段落、連結與表單等內容的骨架。我的每個網站都是從 HTML 開始，再一層一層加上樣式與互動。", en: "The markup language that structures a web page, defining headings, paragraphs, links, forms, and the skeleton of the content. Every site I build starts with HTML, then layers on styling and interaction." },
    { name: "CSS", cat: "frontend", level: "using", zh: "控制網頁外觀、排版與動畫的樣式語言，決定顏色、間距與版面配置。我用 CSS 做出深色高級風格的介面，也處理手機與桌機不同的版面。", en: "The styling language that controls a page's look, layout, and animation, from colors and spacing to the overall arrangement. I use CSS to build dark premium interfaces and to adapt layouts between phones and desktops." },
    { name: "JavaScript", cat: "frontend", level: "using", zh: "為網頁加入互動與邏輯的程式語言，處理點擊、表單、資料請求與動畫。我的網站與工具裡的互動功能，幾乎都靠它來實現。", en: "The programming language that adds interaction and logic to web pages, handling clicks, forms, data requests, and animation. Almost every interactive feature in my sites and tools is built with it." },
    { name: "TypeScript", cat: "frontend", level: "using", zh: "在 JavaScript 之上加上型別的語言，能在寫程式時就抓到錯誤。StudyNova AI 與 FLUXKIT 的前後端都是用 TypeScript 寫的。", en: "A language that adds types on top of JavaScript, catching mistakes while you write code instead of after it runs. The frontend and backend of both StudyNova AI and FLUXKIT are written in TypeScript." },
    { name: "React", cat: "frontend", level: "using", zh: "用元件建立互動介面的前端函式庫，把介面拆成可重複使用的小塊。我用它來做 StudyNova AI 與 FLUXKIT 的操作介面。", en: "A frontend library for building interactive interfaces from reusable components, breaking a UI into small pieces that can be combined. I use it for the interfaces of StudyNova AI and FLUXKIT." },
    { name: "Next.js", cat: "frontend", level: "using", zh: "以 React 為基礎的全端框架，提供路由、伺服器端渲染與 API 路由。我的作品網站、StudyNova AI 與 FLUXKIT 都是用 Next.js 建立的。", en: "A full-stack framework built on React, providing routing, server-side rendering, and API routes. My portfolio site, StudyNova AI, and FLUXKIT are all built with Next.js." },
    { name: "Tailwind CSS", cat: "frontend", level: "using", zh: "用工具類別快速設計介面的 CSS 框架，不用寫一堆自訂樣式就能排版。我用它來做三個產品的介面，包含深色主題與響應式版面。", en: "A CSS framework that styles interfaces with utility classes, so layouts come together without writing piles of custom styles. I use it across all three of my products, including the dark theme and responsive layouts." },
    { name: "Responsive Design", cat: "frontend", level: "using", zh: "讓網站在手機、平板與桌機上都好用的設計方法，版面會依螢幕大小自動調整。我的作品在 390px 的手機與桌機上都要能正常瀏覽，沒有橫向捲動。", en: "The practice of making a site work well on phones, tablets, and desktops, with layouts that adapt to the screen size. My sites are checked to read cleanly on a 390px phone screen as well as on desktop, with no horizontal scrolling." },
    { name: "PWA", cat: "frontend", level: "learning", zh: "漸進式網頁應用：可以安裝到手機主畫面、在離線時也能部分使用的網站技術。我還在學習，目標是讓未來的產品用起來更像原生應用。", en: "Progressive web apps: web technology that can be installed on a phone home screen and partly work offline. I am still learning it, aiming to make future products feel more like native apps." },
    // UI/UX
    { name: "UI/UX Design", cat: "uiux", level: "using", zh: "規劃介面流程與視覺，讓產品好懂、好用。從首頁到管理介面，我先想好使用者要怎麼操作，再決定畫面長什麼樣子。", en: "Planning interface flows and visuals so a product is clear and easy to use. From the homepage to the management screens, I work out how a visitor will use it first, then decide how the screen should look." },
    // Backend — 操作與規劃經驗
    { name: "Node.js", cat: "backend", level: "used_in_project", zh: "執行 JavaScript 的後端環境，用來寫 API 與伺服器邏輯。我的專案後端都跑在 Node.js 上，處理登入、資料與檔案。", en: "The backend runtime for JavaScript, used to write APIs and server logic. The backends of my projects run on Node.js, handling login, data, and files." },
    { name: "REST API", cat: "backend", level: "used_in_project", zh: "前後端溝通的介面設計方式，用固定的網址與方法交換資料。我用 REST API 連接前端介面與後端資料庫。", en: "The standard way to design interfaces between frontend and backend, exchanging data through fixed URLs and methods. I use REST APIs to connect my interfaces with the backend database." },
    { name: "會員驗證與權限管理", enName: "Membership Auth & Permissions", cat: "backend", level: "used_in_project", zh: "處理登入、Session 與權限的實作，確認只有對的人能看到對的內容。StudyNova AI 與 FLUXKIT 的會員與管理功能都靠這套機制。", en: "Login, sessions, and permissions, making sure only the right people can see the right content. The membership and management features of StudyNova AI and FLUXKIT rely on this." },
    { name: "後端 API 設計", enName: "Backend API Design", cat: "backend", level: "used_in_project", zh: "規劃 API 路由、輸入驗證與錯誤處理，讓前後端合作順暢。我在每個專案裡都先想好 API 要怎麼設計，再開始寫前端。", en: "Planning API routes, input validation, and error handling so frontend and backend work smoothly together. In every project I design the API first, then build the frontend on top of it." },
    { name: "檔案上傳與處理", enName: "File Upload & Processing", cat: "backend", level: "used_in_project", zh: "圖片與檔案的上傳、驗證與儲存，包含檢查格式、大小與安全性。FLUXKIT 與 StudyNova AI 的教材上傳、圖片處理都用到它。", en: "Uploading, validating, and storing images and files, including checks on format, size, and safety. Material uploads in StudyNova AI and image handling in FLUXKIT both use it." },
    { name: "排程與背景任務", enName: "Scheduling & Background Jobs", cat: "backend", level: "learning", zh: "在背景執行的排程工作，例如定時清理、寄信或處理上傳的檔案。我還在學習，目標是讓需要時間的工作不再卡住使用者。", en: "Scheduled work that runs in the background, such as timed cleanup, sending mail, or processing uploaded files. I am still learning it, aiming to keep slow jobs from blocking the user." },
    // Database
    { name: "PostgreSQL", cat: "database", level: "using", zh: "主要的關聯式資料庫，用表格與關聯存放使用者的資料。StudyNova AI、FLUXKIT 與這個作品網站的資料都存在 PostgreSQL 裡。", en: "My main relational database, storing user data in tables and relations. The data for StudyNova AI, FLUXKIT, and this portfolio site all live in PostgreSQL." },
    { name: "Neon", cat: "database", level: "using", zh: "雲端 PostgreSQL 服務，把資料庫託管在雲端、不用自己架伺服器。StudyNova AI 的資料庫就是部署在 Neon 上。", en: "A cloud PostgreSQL service that hosts the database so no server of my own is needed. The StudyNova AI database is hosted on Neon." },
    { name: "SQLite", cat: "database", level: "using", zh: "輕量檔案型資料庫，不需要伺服器，適合小型專案與開發測試。我用它來在本機快速測試，不用每次都連雲端資料庫。", en: "A lightweight file-based database that needs no server, suited to small projects and development testing. I use it to test quickly on my own machine without connecting to the cloud database every time." },
    { name: "Drizzle ORM", cat: "database", level: "using", zh: "用 TypeScript 操作資料庫的工具，以程式碼定義資料表與查詢。我的三個產品都是用 Drizzle 存取 PostgreSQL。", en: "A tool for working with databases in TypeScript, defining tables and queries in code. All three of my products use Drizzle to access PostgreSQL." },
    { name: "資料庫 Schema 設計", enName: "Database Schema Design", cat: "database", level: "using", zh: "規劃資料表、欄位、關聯與索引，決定資料要怎麼存放才好查、好維護。StudyNova AI 有 80 多張資料表，都是這樣一張一張規劃出來的。", en: "Designing tables, fields, relations, and indexes, deciding how data should be stored so it stays easy to query and maintain. StudyNova AI has more than 80 tables, each planned this way." },
    { name: "SQL", cat: "database", level: "using", zh: "查詢與操作關聯式資料庫的語言，用來讀取、新增、修改與刪除資料。我寫查詢與資料庫遷移時都會用到 SQL。", en: "The language for querying relational databases, used to read, add, update, and delete data. I use SQL when writing queries and database migrations." },
    { name: "Prisma ORM", cat: "database", level: "planned", zh: "另一套用 TypeScript 操作資料庫的工具，以 Schema 定義資料表、自動產生查詢用的型別。目前在接觸與規劃階段，尚未作為主要 ORM 使用。", en: "Another TypeScript tool for working with databases, defining tables in a schema and generating typed queries. I am still in the exploring and planning stage with it and have not used it as my main ORM." },
    { name: "Redis", cat: "database", level: "planned", zh: "以記憶體為主的資料儲存服務，常被用來做快取與任務佇列。StudyNova AI 的設計裡有把它規劃進來，目前在研究階段，尚未在正式專案使用。", en: "An in-memory data store often used for caching and task queues. It is part of the StudyNova AI design, and I am still researching it, so I have not used it in a production project yet." },
    // AI & API
    { name: "OpenAI API", cat: "ai", level: "using", zh: "串接 OpenAI 模型的服務，讓網站能使用 AI 功能。我在 StudyNova AI 裡用它來做 AI 出題、重點整理與成績分析。", en: "Connecting OpenAI models so a website can offer AI features. I use it in StudyNova AI for AI-generated quizzes, key-point summaries, and grade analysis." },
    { name: "Gemini API", cat: "ai", level: "using", zh: "串接 Google Gemini 模型的服務，作為 AI 功能的另一個模型來源。我的產品用多模型備援的方式串接 AI，Gemini 是其中的一個選擇。", en: "Connecting Google Gemini models as another source for AI features. My products connect AI with a multi-model fallback, and Gemini is one of the options." },
    { name: "OpenRouter", cat: "ai", level: "using", zh: "一個能用同一個介面使用多個 AI 模型的服務。我用它來在不同模型之間切換，不用為每個模型各寫一套串接方式。", en: "A service that gives access to many AI models through one interface. I use it to switch between models without writing a separate integration for each one." },
    { name: "Prompt Engineering", cat: "ai", level: "using", zh: "設計給 AI 的提示詞，讓回應更準確、更有用。AI 出題、OCR 轉換與成績分析的效果，很大程度取決於提示詞寫得好不好。", en: "Designing the prompts given to AI so responses are accurate and useful. The quality of AI quizzes, OCR conversions, and grade analysis depends a lot on how well the prompts are written." },
    { name: "AI 文件分析與 OCR", enName: "AI Document Analysis & OCR", cat: "ai", level: "using", zh: "用 AI 與 OCR 讀取文件與圖片中的文字，再進一步整理成重點、單字或題目。StudyNova AI 的教材上傳與 FLUXKIT 的 PDF 工具都用到它。", en: "Reading text from documents and images with AI and OCR, then organizing it into key points, vocabulary, or questions. Material uploads in StudyNova AI and the PDF tools in FLUXKIT both use it." },
    { name: "AI Integration", cat: "ai", level: "using", zh: "把 AI 功能整合進網站與產品，讓 AI 成為產品的一部分，而不是一個獨立的聊天視窗。StudyNova AI 與 FLUXKIT 的 AI 功能都是這樣做出來的。", en: "Weaving AI features into websites and products so AI is part of the product, not a separate chat window. The AI features in StudyNova AI and FLUXKIT are built this way." },
    { name: "NVIDIA API", cat: "ai", level: "learning", zh: "NVIDIA 提供的 AI API，可用來跑影像與語言模型。我還在學習怎麼使用它，FLUXKIT 的圖片 AI 模式就是走伺服器端 AI 串接的路線。", en: "AI APIs from NVIDIA for running image and language models. I am still learning to use them, and the image AI modes in FLUXKIT follow this server-side AI approach." },
    { name: "Cloudflare Workers AI", cat: "ai", level: "learning", zh: "在 Cloudflare 邊緣網路上跑 AI 推論的服務，不需要自己架伺服器。我還在學習它的用法，看看哪些 AI 功能適合放在邊緣執行。", en: "A service for running AI inference on the Cloudflare edge network, with no server of my own to run. I am still learning how to use it and which AI features fit well on the edge." },
    { name: "Ollama（本地 AI）", enName: "Ollama (Local AI)", cat: "ai", level: "learning", zh: "在本機電腦上跑 AI 模型的工具，不需要把資料送到雲端。我還在學習，目標是讓一些 AI 功能能在自己的電腦上完成。", en: "A tool for running AI models on your own computer, without sending data to the cloud. I am still learning it, aiming to run some AI features locally." },
    { name: "AI Model Routing", cat: "ai", level: "learning", zh: "依需求把請求送到不同 AI 模型的做法，例如依任務選最合適的模型。我還在學習怎麼設計切換規則，讓 AI 功能又穩又省。", en: "Sending requests to different AI models depending on the task, picking the best fit for each job. I am still learning how to design the routing rules so AI features stay reliable and efficient." },
    { name: "AI 自動故障切換", enName: "AI Auto Failover", cat: "ai", level: "learning", zh: "當一個 AI 服務失敗時，自動改用備援模型繼續提供服務的機制。我還在學習怎麼設計切換與重試，讓 AI 功能在服務出問題時也不中斷。", en: "Automatically switching to a backup model when one AI service fails, so the feature keeps working. I am still learning how to design the fallback and retries so AI features stay up when a service has trouble." },
    // Deployment
    { name: "Git", cat: "deployment", level: "using", zh: "版本控制工具，記錄程式碼的每一次變更，改壞了也能回到之前的版本。我的每個專案都用 Git 管理，程式碼變更都有紀錄可查。", en: "Version control for tracking every change to the code, so a broken change can be rolled back. Every project of mine is managed with Git, so each change is recorded." },
    { name: "GitHub", cat: "deployment", level: "using", zh: "存放程式碼、管理專案的平台，也是部署的來源。我的公開專案放在 GitHub 上，作品網站就是從 GitHub 部署的。", en: "A platform for hosting code and managing projects, and the source for deployments. My public projects live on GitHub, and this portfolio site deploys from there." },
    { name: "Vercel", cat: "deployment", level: "using", zh: "部署 Next.js 網站的雲端平台，推送程式碼後自動完成建置與上線。StudyNova AI 就是部署在 Vercel 上，隨時可以開啟使用。", en: "A cloud platform for deploying Next.js sites, building and publishing automatically after code is pushed. StudyNova AI is deployed on Vercel and ready to open any time." },
    { name: "Cloudflare", cat: "deployment", level: "used_in_project", zh: "提供網域、CDN 與邊緣服務的平台，讓網站載入更快、更穩定。我在專案裡用它來處理網域與內容傳遞。", en: "A platform for domains, CDN, and edge services, making sites load faster and stay stable. I use it in my projects for domains and content delivery." },
    { name: "GitHub Pages", cat: "deployment", level: "used_in_project", zh: "用 GitHub 免費發布靜態網站的服務，不需要另外架伺服器。我用它來發布早期的靜態網站與練習作品。", en: "A free service from GitHub for publishing static websites, with no separate server needed. I use it to publish early static sites and practice work." },
    { name: "S3 相容物件儲存", enName: "S3-Compatible Object Storage", cat: "deployment", level: "used_in_project", zh: "用來存放上傳的圖片與檔案的雲端儲存服務，以網址的方式存取。StudyNova AI 與 FLUXKIT 上傳的檔案都存在這類儲存裡。", en: "Cloud storage for uploaded images and files, accessed by URL. Files uploaded in StudyNova AI and FLUXKIT are stored in this kind of storage." },
    // Tools
    { name: "VS Code", cat: "tools", level: "using", zh: "日常寫程式的編輯器，搭配擴充功能與內建終端機。我的三個產品、從第一行程式到部署，都是在 VS Code 裡完成的。", en: "My daily code editor, with extensions and a built-in terminal. All three of my products, from the first line of code to deployment, were written in VS Code." },
    { name: "環境變數管理", enName: "Environment Variable Management", cat: "tools", level: "using", zh: "管理 API 金鑰與設定的做法，把機密放在環境變數裡、不寫進程式碼。我的專案都用這種方式保管金鑰，避免外洩。", en: "Managing API keys and settings through environment variables, keeping secrets out of the code. All my projects store keys this way to avoid leaking them." },
    { name: "Windows / PowerShell", cat: "tools", level: "used_in_project", zh: "在 Windows 上用 PowerShell 執行開發與部署指令的工作環境。我平常就在 Windows 上開發，部署指令也是在這裡執行的。", en: "Running development and deployment commands in PowerShell on Windows. I develop on Windows day to day, and my deploy commands run there too." },
    { name: "Web Push", cat: "tools", level: "learning", zh: "網頁推播通知的技術，可以在使用者離開網站後傳送提醒。我還在學習，目標是讓未來的產品能主動提醒使用者。", en: "Web push notification technology, sending reminders even after the user leaves the site. I am still learning it, aiming to let future products reach out to users proactively." },
    { name: "PDF 處理", enName: "PDF Processing", cat: "tools", level: "using", zh: "處理 PDF 的重排、壓縮、轉成圖片與標註，FLUXKIT 裡的一組工具就是做這些。PDF 是 FLUXKIT 最常用的檔案類型之一。", en: "Reordering, compressing, converting to images, and annotating PDFs, one group of tools in FLUXKIT does exactly this. PDF is one of the most common file types FLUXKIT handles." },
    { name: "OCR 文字辨識", enName: "OCR Text Recognition", cat: "tools", level: "using", zh: "從圖片與 PDF 辨識出文字的技術，支援繁體中文與英文。StudyNova AI 的教材 OCR 與 FLUXKIT 的 PDF OCR 都靠它把圖片變成可以搜尋、編輯的文字。", en: "Recognizing text from images and PDFs, in Traditional Chinese and English. Material OCR in StudyNova AI and PDF OCR in FLUXKIT both use it to turn pictures into searchable, editable text." },
    { name: "Canvas", cat: "tools", level: "using", zh: "在瀏覽器裡直接處理圖片的技術，可以裁切、縮放、加濾鏡與繪圖。FLUXKIT 的圖片工具大多是在 Canvas 上完成的，不用把檔案上傳到伺服器。", en: "Technology for processing images directly in the browser: cropping, resizing, filters, and drawing. Most of the image tools in FLUXKIT are built on Canvas, so files never need to be uploaded to a server." },
    { name: "圖片與影片處理工作流程", enName: "Image & Video Processing Workflows", cat: "tools", level: "using", zh: "把圖片與影片的轉檔、壓縮、裁切等步驟串成一條順暢流程的做法。FLUXKIT 的影音工具就是這樣設計的，讓使用者一步一步完成處理。", en: "Chaining image and video steps, converting, compressing, and trimming, into one smooth workflow. The media tools in FLUXKIT are designed this way, guiding the user through each step." },
    { name: "檔案格式轉換", enName: "File Format Conversion", cat: "tools", level: "using", zh: "在文件、圖片與壓縮檔等格式之間互相轉換，例如把 DOCX 轉成 PDF。FLUXKIT 裡的轉檔工具就是做這件事，讓使用者不用另外找網站轉檔。", en: "Converting between document, image, and archive formats, such as turning a DOCX into a PDF. The conversion tools in FLUXKIT do exactly this, so users do not need another site just to convert a file." },
    { name: "Sharp 圖片處理", enName: "Sharp Image Processing", cat: "tools", level: "learning", zh: "以速度見長的伺服器端圖片處理函式庫，可以調整大小、裁切與轉換格式。我還在學習，目標是用它來處理需要伺服器端完成的圖片工作。", en: "A fast server-side image processing library for resizing, cropping, and converting formats. I am still learning it, aiming to use it for image work that needs to happen on the server." },
  ];
  // skills has no unique constraint on name: check by name first so a
  // re-run never duplicates a skill (and never overwrites an admin edit).
  const catIds = new Map<string, string | null>();
  for (const c of skillCats) {
    const [row] = await db.select({ id: skillCategories.id }).from(skillCategories).where(eq(skillCategories.slug, c.slug)).limit(1);
    catIds.set(c.slug, row?.id ?? null);
  }
  const sortCounters = new Map<string, number>();
  for (const s of skillSeeds) {
    const [existing] = await db.select({ id: skills.id, nameEn: skills.nameEn }).from(skills).where(eq(skills.name, s.name)).limit(1);
    if (existing) {
      // Backfill the English name for skills seeded before nameEn existed.
      if (!existing.nameEn && s.enName) await db.update(skills).set({ nameEn: s.enName }).where(eq(skills.id, existing.id));
      continue;
    }
    const order = (sortCounters.get(s.cat) ?? 0) + 1;
    sortCounters.set(s.cat, order);
    await db.insert(skills).values({
      name: s.name, nameEn: s.enName ?? null, categoryId: catIds.get(s.cat) ?? null, level: s.level,
      descriptionZh: s.zh, descriptionEn: s.en, isPublic: true, sortOrder: order,
    });
  }
  console.log("Seed complete: categories, skill categories, site settings (incl. public contact email + positioning), 2 published projects (StudyNova AI, FLUXKIT demo online) + 4 draft directions, 51 skills. No fake data seeded.");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
