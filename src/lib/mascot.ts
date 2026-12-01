// 阿狐 (A-Hu) — the WEIYUEN.DEV brand mascot name (replaces 阿橘, 2026-12-01).
//
// This file MUST stay free of "use client": the mascot name is used in
// template literals by Server Components (home page, footer, admin
// dashboard). Keeping the constants in this plain module guarantees real
// strings on both server and client. The artwork is rendered by the
// image-free CSS 3D component in src/components/Mascot.tsx.
//
// Renaming: change the two constants below; the model needs no change.
// Locale: zh-TW renders "阿狐", en renders "A-Hu" (no CJK on English pages).

export const MASCOT_NAME = "阿狐";
export const MASCOT_NAME_EN = "A-Hu";
