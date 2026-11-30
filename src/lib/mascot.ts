// 阿橘 (A-Ju) — the WEIYUEN.DEV brand mascot name.
//
// This file MUST stay free of "use client": the mascot name is used in
// template literals by Server Components (home page, footer, admin
// dashboard). When these constants lived in the client component
// src/components/Mascot.tsx, the server bundle received a client-reference
// proxy (an empty object) instead of the string, so every `${MASCOT_NAME}`
// rendered as "[object Object]" on the live site (2026-11-30). Keeping the
// constants in this plain module guarantees real strings on both server
// and client. The artwork itself stays in Mascot.tsx / public/mascot.svg.
//
// Renaming: change the two constants below; the art needs no change.
// Locale: zh-TW renders "阿橘", en renders "A-Ju" (no CJK on English pages).

export const MASCOT_NAME = "阿橘";
export const MASCOT_NAME_EN = "A-Ju";
