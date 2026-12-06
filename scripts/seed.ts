// Seed: ONLY real, confirmed defaults. No fake messages, analytics, clients, or stats.
// - 6 project directions Wei named. StudyNova AI published 2026-12-05;
//   FLUXKIT published 2026-12-06 (see the entry below). The other four
//   stay status=draft, NO "completed" claim.
//   FLUXKIT (2026-11-29, verified from Wei's private repo roy445/FLUXKIT):
//   demo URL https://fluxkit.onrender.com (Render, confirmed by Wei),
//   demo_status=cooling (Render free tier sleeps when idle — the first visit
//   needs a warm-up; Wei can change it in admin at any time).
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
  // Theme + promo (Admin → Settings can change them; re-seed never overwrites).
  "site_theme", "theme_schedules",
  "promo_enabled", "promo_label_zh", "promo_label_en",
  "promo_message_zh", "promo_message_en", "promo_theme",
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
    { key: "site_name", value: "WEIYUEN.DEV" },
    { key: "tagline", value: "Building Ideas Into Real Products." },
    { key: "contact_email", value: PUBLIC_CONTACT_EMAIL },
    { key: "github_url", value: null },
    { key: "default_locale", value: "zh-TW" },
    { key: "display_name", value: "Wei" },
    { key: "hero_text", value: null, valueZh: "你好，我是一名熱愛網站開發、人工智慧及產品設計的學生開發者。我喜歡將自己的想法轉化成真正能使用的產品，持續探索新技術，並透過實際專案累積經驗。", valueEn: "Hi, I'm a student developer who loves web development, AI, and product design. I turn my ideas into real, usable products, keep exploring new technologies, and grow through hands-on projects." },
    // Wei's positioning (2026-11-29): Full-Stack & AI Developer.
    { key: "title", value: "Full-Stack & AI Developer", valueZh: "全端網站開發・人工智慧整合", valueEn: "Full-Stack & AI Developer" },
    { key: "bio", value: null, valueZh: "Hi, I'm Wei.\n\n一位熱愛 AI、程式設計與科技創作的開發者。我喜歡把腦中的想法化為實際的產品，從網站、工具到 AI 應用，持續探索技術能做到的更多可能。\n\n對我而言，開發不只是寫程式，更是一種創造的方式。我享受從零開始打造專案、解決問題、改善體驗，以及讓自己的想法真正被實現的過程。\n\n這個網站，記錄著我的創作、探索與成長。", valueEn: "Hi, I'm Wei.\n\nI'm a developer who loves AI, programming, and creating with technology. I enjoy turning the ideas in my head into real products — from websites and tools to AI applications — and I keep exploring what technology can do.\n\nFor me, development is more than writing code; it's a way to create. I enjoy building projects from scratch, solving problems, improving the experience, and watching my ideas truly come to life.\n\nThis website is a record of my creations, explorations, and growth." },
    { key: "philosophy", value: null, valueZh: "我相信，創意不應該停留在想像。\n\n每個專案都源自一個想法，而我希望透過科技與程式，將這些想法轉化為真正有價值的產品。我重視功能、體驗、設計與細節，也不斷嘗試新的技術，突破既有的限制。\n\n我不追求只是完成作品，而是希望每一次開發，都能讓產品更好，也讓自己更進步。", valueEn: "I believe creativity should never stay in the imagination.\n\nEvery project starts with an idea, and I want to use technology and programming to turn those ideas into products of real value. I care about function, experience, design, and detail, and I keep trying new technologies to push past existing limits.\n\nI don't aim to merely finish a work — I hope every build makes the product better, and makes me better too." },
    { key: "vision", value: null, valueZh: "我希望透過科技，創造更多可能。\n\n持續探索 AI、軟體開發與創新應用，打造真正能被使用、能解決問題，甚至能改變一些事情的產品。\n\n從一個想法開始，透過不斷學習與創作，走向更大的世界。", valueEn: "I hope to create more possibilities through technology.\n\nI'll keep exploring AI, software development, and innovative applications, building products that are truly used, that solve real problems, and that might even change something.\n\nStarting from one idea, learning and creating all the way, toward a bigger world." },
    { key: "seo_title", value: "WEIYUEN.DEV — Student Independent Developer" },
    { key: "seo_description", value: "Building Ideas Into Real Products. Student independent developer portfolio." },
    // Manual site status (Admin → Settings can change it; default online).
    { key: "site_status", value: "online" },
    { key: "status_message_zh", value: null },
    { key: "status_message_en", value: null },
    // Site theme (Admin → Settings → 網站主題）: null = auto by schedule.
    // Schedules default to the built-in festive defaults (Halloween Oct 1–31,
    // Christmas Dec 1–26) — an empty JSON array means "use the defaults".
    { key: "site_theme", value: null },
    { key: "theme_schedules", value: "[]" },
    // Promo / announcement banner (Admin → Settings → 優惠公告）: off by
    // default, no price anywhere — the banner only carries a label + message.
    { key: "promo_enabled", value: "0" },
    { key: "promo_label_zh", value: null },
    { key: "promo_label_en", value: null },
    { key: "promo_message_zh", value: null },
    { key: "promo_message_en", value: null },
    { key: "promo_theme", value: null },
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
  const ABOUT_COPY_REVISIONS: { key: "bio" | "philosophy"; oldZh: string; oldEn: string }[] = [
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
  ];
  const aboutNew = new Map(settings.filter((s) => s.key === "bio" || s.key === "philosophy").map((s) => [s.key, s]));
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
        background: "StudyNova AI 是我為台灣國中／高中學生打造的全端學習平台：AI 學習平台、個人學習管理、成績分析、教材分析、OCR、錯題、測驗、錄音分析、每週小考、社交分享、Novi AI 助理、Nova 養成與管理後台，全部整合在同一個產品裡。所有資料都真實寫入 PostgreSQL，經過伺服器驗證、授權、交易與稽核。",
        problem: "讀書常常要開好幾個不同的工具：查單字、做筆記、找題目、記錯題、算成績，資料散在各處，複習也沒有系統。",
        purpose: "做一個真正能每天用的讀書平台：從讀書計畫、教材、測驗到錯題與小考都在同一個地方，AI 幫忙整理重點、出題與分析，讓學習更聰明、進步看得見。",
        features: "AI 讀書計畫、專注計時器、每日任務與連續天數；成績登錄（段考／小考／模擬考／作業／平時）與 AI 成績分析、目標分數與考試倒數；教材上傳（PDF／TXT／圖片）與 AI 重點、單字、句子、筆記；OCR 多圖上傳、排序、旋轉、裁切、螢光筆框選、AI OCR 與 8 種 AI 轉換；AI 出題（6 種題型、5 種難度）、自動計分與錯題自動建檔；錯題本（錯誤次數、複習次數、熟練度、間隔複習、AI 更簡單解法）；單字／句子（單字卡、中英互測、拼寫、限時挑戰、TTS 朗讀）；錄音分析（AI 逐字稿、流暢度、正確度、完整度、語速評分、漏字偵測）；每週小考（考卷／答案分開上傳、AI OCR 與題答配對、管理員確認才發布）；社交（NOVA ID 好友、讀書房共同計時、分享卡）；Nova 點數、XP、成就、Novi 五級養成與商店；管理後台（使用者、公告、活動、優惠碼、題庫匯入、AI 健康、稽核紀錄）。",
        myRole: "獨立開發者：產品規劃、前端、後端、資料庫、AI 串接與部署全部自己完成。",
        process: "Next.js（App Router）+ TypeScript + Tailwind CSS 4 前端；PostgreSQL + Drizzle ORM（80+ 資料表）；Redis + BullMQ 佇列（未設定時自動改用 PostgreSQL 佇列）；檔案以 S3 相容儲存、私有存取；AI 以多模型備援串接；部署在 Vercel。",
        outcome: "已完成 AI 學習平台、成績分析、教材 OCR、AI 出題、錯題本、單字、錄音分析、每週小考、社交、Nova 點數與管理後台，並上線於 Vercel。已知限制：Nova Pro 目前關閉自行購買；部分功能需管理員設定（如 AI Provider 金鑰、推播金鑰）才能完整使用。",
      },
      en: {
        title: "StudyNova AI",
        subtitle: "An AI learning platform built for junior and senior high school students in Taiwan",
        summary: "AI study plans, grade analysis, material OCR, AI-generated quizzes, a wrong-question book, vocabulary, voice scoring, and weekly quizzes — a full-stack learning platform backed by a real database.",
        background: "StudyNova AI is a full-stack learning platform I built for junior and senior high school students in Taiwan: an AI learning platform, personal study management, grade analysis, material analysis, OCR, wrong questions, quizzes, voice analysis, weekly quizzes, social sharing, the Novi AI assistant, Nova progression, and an admin panel — all in one product. All data is written to a real PostgreSQL database, verified server-side, with authorization, transactions, and auditing.",
        problem: "Studying usually means juggling several different tools: looking up vocabulary, taking notes, finding questions, tracking wrong answers, and calculating grades — data scattered everywhere, and review with no system.",
        purpose: "To build a study platform you can actually use every day: study plans, materials, quizzes, wrong questions, and weekly quizzes in one place, with AI organizing key points, generating questions, and analyzing progress — so learning is smarter and progress is visible.",
        features: "AI study plans, a focus timer, daily tasks, and streaks; grade logging (midterms, quizzes, mock exams, homework, daily grades) with AI grade analysis, target scores, and exam countdowns; material uploads (PDF/TXT/images) with AI key points, vocabulary, sentences, and notes; OCR with multi-image upload, ordering, rotation, cropping, highlighter selection, AI OCR, and 8 AI conversions; AI-generated quizzes (6 question types, 5 difficulty levels), auto-grading, and automatic wrong-question records; a wrong-question book (error counts, review counts, mastery, spaced review, simpler AI explanations); vocabulary and sentences (flashcards, zh-en quizzes, spelling, timed challenges, TTS reading); voice analysis (AI transcripts, fluency, accuracy, completeness, and speed scores, missed-word detection); weekly quizzes (separate question/answer uploads, AI OCR with question-answer matching, published only after admin review); social features (NOVA ID friends, shared study rooms, share cards); Nova points, XP, achievements, five-level Novi progression, and a shop; an admin panel (users, announcements, events, promo codes, question-bank import, AI health, audit logs).",
        myRole: "Sole independent developer: product planning, frontend, backend, database, AI integration, and deployment — all by me.",
        process: "Next.js (App Router) + TypeScript + Tailwind CSS 4 frontend; PostgreSQL + Drizzle ORM (80+ tables); Redis + BullMQ queue (falls back to a PostgreSQL queue when not configured); files on S3-compatible storage with private access; AI connected with a multi-model fallback; deployed on Vercel.",
        outcome: "Shipped the AI learning platform, grade analysis, material OCR, AI quizzes, wrong-question book, vocabulary, voice analysis, weekly quizzes, social features, Nova points, and the admin panel, live on Vercel. Known limits: Nova Pro self-purchase is currently closed; some features need admin setup (such as AI provider keys and push keys) to work fully.",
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
    // README's deployment). Render's free tier sleeps when idle, so the
    // demo_status is "cooling" with a warm-up note; Wei can change it in
    // Admin → Projects at any time.
    // github_url stays empty: the repo is private, a public link would 404.
    // coverImageUrl = "/fluxkit-cover.jpg": Wei's upload (2026-12-06,
    // commit 749cb59f, blob f009e141…) — a real screenshot of the FLUXKIT
    // homepage, 1200x630. The live SQL sets the same path after deploy.
    {
      slug: "fluxkit", category: "web", status: "published",
      demoUrl: "https://fluxkit.onrender.com", demoStatus: "cooling",
      demoStatusMessageZh: "第一次點開可能要等一下下暖機。",
      demoStatusMessageEn: "The first visit may take a moment to warm up.",
      coverImageUrl: "/fluxkit-cover.jpg",
      techStack: FLUXKIT_TECH, tags: FLUXKIT_TECH,
      zh: {
        title: "FLUXKIT",
        subtitle: "All-in-One File & Media Studio — 什麼都有，一個強大的工作區",
        summary: "瀏覽器端一次搞定圖片、影片、音訊、PDF、OCR 與文件的 66 個工具工作區，附會員、點數與管理後台。",
        background: "FLUXKIT 是我獨立開發的 all-in-one 檔案與媒體工作區：把散落在不同網站的圖片、影片、PDF、OCR 與文件工具收進同一個產品，多數檔案處理直接在瀏覽器完成，不用上傳到伺服器；圖片修復、放大、去背與生成另有 AI 模式可選。",
        problem: "處理圖片、影片或 PDF 常常要開好幾個不同網站，功能零散，還要把檔案傳到別人的伺服器。",
        purpose: "做一個什麼都有的工作區：打開瀏覽器就能處理檔案，同時有會員、點數與管理後台，讓它成為真正能用的產品，而不只是工具集合。",
        features: "66 個工具：圖片（Canvas 2D、EXIF、修復、去背、AI 生成；修復／放大／去背另有 AI 模式）、影片／音訊（FFmpeg.wasm、字幕、浮水印）、PDF（重排、壓縮、轉圖、標註、簽名、OCR）、OCR（繁中／英文）、文件（DOCX／PPTX 轉 PDF）、檔案（壓縮、SHA-256）；會員、點數、任務、預設、回饋、通知、公告、管理後台；Basic／Pro 雙模式（Stripe 付費）。",
        myRole: "獨立開發者：產品規劃、前端、後端、資料庫與部署全部自己完成。",
        process: "Next.js（App Router）+ TypeScript + Tailwind CSS 4 前端；PostgreSQL + Drizzle ORM；NextAuth 會員驗證；Stripe 付費；處理引擎多數在瀏覽器端（FFmpeg.wasm、pdf-lib、pdf.js、Tesseract.js、SheetJS、JSZip），圖片 AI 模式走伺服器端 AI；部署在 Supabase（資料庫）+ Render（Node 服務）。",
        outcome: "已完成 66 個工具、會員／點數／任務／預設／回饋／通知／公告／管理後台與 Basic／Pro 雙模式。已知限制：影片／音訊轉檔需 FFmpeg.wasm CDN（無網路無法使用）；PDF OCR 僅支援繁中／英文；圖片放大／修復同時提供本機演算法與 AI 模式，AI 模式由 AI 生成式模型重繪細節，細節為 AI 生成、非無損還原；DOCX／PPTX 轉換僅支援文字／表格／圖片，無法 100% 還原排版；大檔案受裝置記憶體限制。",
      },
      en: {
        title: "FLUXKIT",
        subtitle: "All-in-One File & Media Studio — Everything You Need. One Powerful Workspace.",
        summary: "A 66-tool workspace for images, video, audio, PDF, OCR, and documents — processed right in the browser, with membership, credits, and an admin panel.",
        background: "FLUXKIT is an all-in-one file & media workspace I built independently: it gathers image, video, PDF, OCR, and document tools that are usually scattered across different sites into one product. Most processing happens directly in the browser — nothing is uploaded to a server — while image repair, upscale, background removal, and generation also offer an AI mode.",
        problem: "Working with images, videos, or PDFs usually means opening several different websites, with scattered features — and uploading your files to someone else's server.",
        purpose: "To build one workspace that has everything: open the browser and get work done, with membership, credits, and an admin panel, so it is a real usable product — not just a collection of tools.",
        features: "66 tools: images (Canvas 2D, EXIF, repair, background removal, AI generation; repair/upscale/background removal also have an AI mode), video/audio (FFmpeg.wasm, subtitles, watermarks), PDF (reorder, compress, to-image, annotate, sign, OCR), OCR (zh-TW/en), documents (DOCX/PPTX to PDF), files (compression, SHA-256); membership, credits, tasks, presets, feedback, notifications, announcements, and an admin panel; Basic/Pro modes with Stripe payments.",
        myRole: "Sole independent developer: product planning, frontend, backend, database, and deployment — all by me.",
        process: "Next.js (App Router) + TypeScript + Tailwind CSS 4 frontend; PostgreSQL + Drizzle ORM; NextAuth for membership; Stripe payments; most processing engines run in the browser (FFmpeg.wasm, pdf-lib, pdf.js, Tesseract.js, SheetJS, JSZip), while the image AI modes run server-side; deployed on Supabase (database) + Render (Node service).",
        outcome: "Shipped 66 tools, membership/credits/tasks/presets/feedback/notifications/announcements/admin panel, and Basic/Pro modes. Known limits: video/audio conversion needs the FFmpeg.wasm CDN (no offline use); PDF OCR supports zh-TW/en only; image upscale/repair offer both a local-algorithm mode and an AI mode — the AI mode redraws details with a generative AI model, so details are AI-generated, not a lossless restoration; DOCX/PPTX conversion covers text/tables/images only, not 100% layout; large files are limited by device memory.",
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
    { name: "HTML", cat: "frontend", level: "using", zh: "用來建立網頁結構的標記語言。", en: "Markup language for structuring web pages." },
    { name: "CSS", cat: "frontend", level: "using", zh: "設計網頁外觀、排版與動畫的樣式語言。", en: "Styling language for layout, appearance, and animation." },
    { name: "JavaScript", cat: "frontend", level: "using", zh: "為網頁加入互動與邏輯的程式語言。", en: "Programming language for interactive web logic." },
    { name: "TypeScript", cat: "frontend", level: "using", zh: "為 JavaScript 加上型別的語言，用在前後端專案。", en: "Typed superset of JavaScript, used across frontend and backend projects." },
    { name: "React", cat: "frontend", level: "using", zh: "用元件建立互動介面的前端函式庫。", en: "Component-based library for interactive interfaces." },
    { name: "Next.js", cat: "frontend", level: "using", zh: "全端 React 框架，用來建立網站與後台。", en: "Full-stack React framework for sites and admin panels." },
    { name: "Tailwind CSS", cat: "frontend", level: "using", zh: "用工具類別快速設計介面的 CSS 框架。", en: "Utility-first CSS framework for fast UI styling." },
    { name: "Responsive Design", cat: "frontend", level: "using", zh: "讓網站在手機、平板與桌機都好用。", en: "Making sites work well on phones, tablets, and desktops." },
    { name: "PWA", cat: "frontend", level: "learning", zh: "正在學習可安裝、離線使用的漸進式網頁應用。", en: "Learning progressive web apps: installable, offline-capable sites." },
    // UI/UX
    { name: "UI/UX Design", cat: "uiux", level: "using", zh: "規劃介面流程與視覺，讓產品好懂好用。", en: "Designing interface flows and visuals so products are clear and easy to use." },
    // Backend — 操作與規劃經驗
    { name: "Node.js", cat: "backend", level: "used_in_project", zh: "後端執行環境，用來寫 API 與伺服器邏輯。", en: "Backend runtime for APIs and server logic." },
    { name: "REST API", cat: "backend", level: "used_in_project", zh: "設計前後端溝通的 API 介面。", en: "Designing API interfaces between frontend and backend." },
    { name: "會員驗證與權限管理", enName: "Membership Auth & Permissions", cat: "backend", level: "used_in_project", zh: "登入、Session 與管理員權限的實作。", en: "Login, sessions, and admin permission handling." },
    { name: "後端 API 設計", enName: "Backend API Design", cat: "backend", level: "used_in_project", zh: "規劃 API 路由、驗證與錯誤處理。", en: "Planning API routes, validation, and error handling." },
    { name: "檔案上傳與處理", enName: "File Upload & Processing", cat: "backend", level: "used_in_project", zh: "圖片與檔案的上傳、驗證與儲存。", en: "Uploading, validating, and storing images and files." },
    { name: "排程與背景任務", enName: "Scheduling & Background Jobs", cat: "backend", level: "learning", zh: "正在學習排程與背景工作的處理方式。", en: "Learning scheduled and background job patterns." },
    // Database
    { name: "PostgreSQL", cat: "database", level: "using", zh: "主要的關聯式資料庫，用在作品與後台。", en: "Main relational database for projects and the admin panel." },
    { name: "Neon", cat: "database", level: "using", zh: "雲端 PostgreSQL 服務，用來部署資料庫。", en: "Cloud PostgreSQL service used to host databases." },
    { name: "SQLite", cat: "database", level: "using", zh: "輕量檔案型資料庫，用在小型專案與開發測試。", en: "Lightweight file-based database for small projects and dev testing." },
    { name: "Drizzle ORM", cat: "database", level: "using", zh: "用 TypeScript 操作資料庫的 ORM。", en: "TypeScript ORM for database access." },
    { name: "資料庫 Schema 設計", enName: "Database Schema Design", cat: "database", level: "using", zh: "規劃資料表、關聯與索引。", en: "Designing tables, relations, and indexes." },
    { name: "SQL", cat: "database", level: "using", zh: "查詢與操作關聯式資料庫的語言。", en: "Language for querying relational databases." },
    { name: "Prisma ORM", cat: "database", level: "planned", zh: "接觸與規劃階段，尚未作為主要 ORM 使用。", en: "Explored and planned; not used as the main ORM yet." },
    { name: "Redis", cat: "database", level: "planned", zh: "規劃與研究階段，尚未在正式專案使用。", en: "Planned and researched; not yet used in a production project." },
    // AI & API
    { name: "OpenAI API", cat: "ai", level: "using", zh: "串接 OpenAI 模型，提供 AI 功能。", en: "Integrating OpenAI models for AI features." },
    { name: "Gemini API", cat: "ai", level: "using", zh: "串接 Google Gemini 模型。", en: "Integrating Google Gemini models." },
    { name: "OpenRouter", cat: "ai", level: "using", zh: "透過 OpenRouter 使用多個 AI 模型。", en: "Accessing multiple AI models through OpenRouter." },
    { name: "Prompt Engineering", cat: "ai", level: "using", zh: "設計提示詞，讓 AI 回應更準確有用。", en: "Designing prompts so AI responses are accurate and useful." },
    { name: "AI 文件分析與 OCR", enName: "AI Document Analysis & OCR", cat: "ai", level: "using", zh: "用 AI 與 OCR 讀取文件與圖片中的文字。", en: "Reading text from documents and images with AI and OCR." },
    { name: "AI Integration", cat: "ai", level: "using", zh: "把 AI 功能整合進網站與產品。", en: "Integrating AI features into websites and products." },
    { name: "NVIDIA API", cat: "ai", level: "learning", zh: "正在學習使用 NVIDIA 的 AI API。", en: "Learning to use NVIDIA's AI APIs." },
    { name: "Cloudflare Workers AI", cat: "ai", level: "learning", zh: "正在學習 Cloudflare 上的 AI 推論服務。", en: "Learning AI inference on Cloudflare Workers." },
    { name: "Ollama（本地 AI）", enName: "Ollama (Local AI)", cat: "ai", level: "learning", zh: "正在學習在本機跑 AI 模型。", en: "Learning to run AI models locally." },
    { name: "AI Model Routing", cat: "ai", level: "learning", zh: "正在學習依需求切換不同 AI 模型。", en: "Learning to route requests across AI models." },
    { name: "AI 自動故障切換", enName: "AI Auto Failover", cat: "ai", level: "learning", zh: "正在學習 AI 服務失敗時自動切換備援。", en: "Learning automatic fallback when an AI service fails." },
    // Deployment
    { name: "Git", cat: "deployment", level: "using", zh: "版本控制，管理程式碼變更。", en: "Version control for managing code changes." },
    { name: "GitHub", cat: "deployment", level: "using", zh: "存放專案、管理 repo 與部署來源。", en: "Hosting repos and serving as the deployment source." },
    { name: "Vercel", cat: "deployment", level: "using", zh: "部署 Next.js 網站的雲端平台。", en: "Cloud platform for deploying Next.js sites." },
    { name: "Cloudflare", cat: "deployment", level: "used_in_project", zh: "用於網域、CDN 與邊緣服務。", en: "Used for domains, CDN, and edge services." },
    { name: "GitHub Pages", cat: "deployment", level: "used_in_project", zh: "用來發布靜態網站。", en: "Used to publish static websites." },
    { name: "S3 相容物件儲存", enName: "S3-Compatible Object Storage", cat: "deployment", level: "used_in_project", zh: "用來存放上傳的圖片與檔案。", en: "Used to store uploaded images and files." },
    // Tools
    { name: "VS Code", cat: "tools", level: "using", zh: "日常寫程式的編輯器。", en: "Daily code editor." },
    { name: "環境變數管理", enName: "Environment Variable Management", cat: "tools", level: "using", zh: "管理金鑰與設定，不把機密寫進程式碼。", en: "Managing keys and config without hardcoding secrets." },
    { name: "Windows / PowerShell", cat: "tools", level: "used_in_project", zh: "在 Windows 上用 PowerShell 執行開發與部署指令。", en: "Running dev and deploy commands in PowerShell on Windows." },
    { name: "Web Push", cat: "tools", level: "learning", zh: "正在學習網頁推播通知。", en: "Learning web push notifications." },
    { name: "PDF 處理", enName: "PDF Processing", cat: "tools", level: "using", zh: "處理 PDF 的重排、壓縮、轉圖與標註。", en: "Reordering, compressing, converting, and annotating PDFs." },
    { name: "OCR 文字辨識", enName: "OCR Text Recognition", cat: "tools", level: "using", zh: "從圖片與 PDF 辨識文字（繁中／英文）。", en: "Recognizing text from images and PDFs (zh-TW/en)." },
    { name: "Canvas", cat: "tools", level: "using", zh: "用 Canvas 在瀏覽器處理圖片。", en: "Processing images in the browser with Canvas." },
    { name: "圖片與影片處理工作流程", enName: "Image & Video Processing Workflows", cat: "tools", level: "using", zh: "串起圖片與影片的轉檔與處理流程。", en: "Wiring up image and video conversion workflows." },
    { name: "檔案格式轉換", enName: "File Format Conversion", cat: "tools", level: "using", zh: "在文件、圖片與壓縮檔格式之間轉換。", en: "Converting between document, image, and archive formats." },
    { name: "Sharp 圖片處理", enName: "Sharp Image Processing", cat: "tools", level: "learning", zh: "正在學習用 Sharp 處理圖片。", en: "Learning image processing with Sharp." },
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
  console.log("Seed complete: categories, skill categories, site settings (incl. public contact email + positioning), 2 published projects (StudyNova AI, FLUXKIT demo cooling) + 4 draft directions, 51 skills. No fake data seeded.");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
