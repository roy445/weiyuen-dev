// Site theme system — REMOVED 2026-12-06 (redesign v3, step 1).
//
// The whole theme system (11 theme ids, the admin theme switcher,
// the auto-schedule with its built-in festive defaults — Halloween
// Oct 1–31, Christmas Dec 1–26, Lunar New Year windows — and the
// festival decorations) was deleted. The site renders the single dark
// premium design (#0A0A0C + amber-gold #D9A441, see :root in
// src/app/globals.css) always, with no data-theme attribute and no
// theme resolution code anywhere.
//
// This file is kept as a stub because snapshot pushes cannot delete
// files. It intentionally exports nothing.
//
// Live databases may still hold old `site_theme` / `theme_schedules` /
// `promo_theme` rows in site_settings. Those rows are inert: nothing
// reads them anymore, and the settings API no longer accepts those
// keys — but the public site never crashes on them.
