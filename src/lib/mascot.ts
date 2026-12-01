// 阿狐 (A-Hu) — the WEIYUEN.DEV brand mascot name (replaces 阿橘, 2026-12-01).
//
// This file MUST stay free of "use client": the mascot name is used in
// template literals by Server Components (home page, footer, admin
// dashboard). Keeping the constants in this plain module guarantees real
// strings on both server and client. The artwork is rendered by the
// PNG-based component in src/components/Mascot.tsx (public/mascot/
// aju-*.png — the same 16 PNG files as the DEMO preview; it replaced
// the image-free CSS 3D version on 2026-12-01).
//
// Renaming: change the two constants below; the artwork needs no change.
// Locale: zh-TW renders "阿狐", en renders "A-Hu" (no CJK on English pages).

export const MASCOT_NAME = "阿狐";
export const MASCOT_NAME_EN = "A-Hu";
