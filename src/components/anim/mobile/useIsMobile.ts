// Mobile detection (redesign v9, Part 1 — mobile animations).
//
// WHY this exists (diagnosis, §1 of redesign-v9-part1-mobile.md): every
// v8 animation that reads as "weak on mobile" is driven by a pointer
// that phones do not have — Magnet / TiltCard / Spotlight / the mouse
// spotlight are all mouse-only by design, `:hover` states never fire on
// touch, and the scroll reveals were tuned for desktop viewports. The
// fix is not "scale the desktop animations up" but to pick genuinely
// mobile variants (press feedback, stronger reveals, sheets) — and to
// pick them automatically, with no manual toggle.
//
// Detection combines three media queries, all via matchMedia:
//   (pointer: coarse)  — the primary pointer is touch
//   (hover: none)      — the device cannot hover
//   (max-width: 640px) — the layout is already the small-screen layout
// A device counts as mobile when it is touch-capable OR narrow. That
// means a touchscreen laptop at 1440px also gets the mobile variants
// (press feedback + stronger reveals) — correct for touch input, and a
// pure-mouse desktop is exactly unchanged from v8.
//
// SSR safety: same pattern as useClientReducedMotion — renders false on
// the server and on first client paint, then flips after mount, so
// there is no hydration mismatch. Callers must therefore render the
// desktop variant first and let the mobile variant take over after
// mount (all v9 call sites do).
"use client";
import { useEffect, useState } from "react";

/** Touch-pointer queries (either one matching means touch input). */
export const TOUCH_QUERIES = ["(pointer: coarse)", "(hover: none)"] as const;
/** Width at/below which the site already uses its small-screen layout
 * (keyboard goes flat, nav collapses — see SkillKeyboard.module.css). */
export const MOBILE_WIDTH_QUERY = "(max-width: 640px)";

/** Pure decision function, exported for tests: given a matchMedia-like
 * predicate, is this a touch device? */
export function matchesTouchMedia(match: (query: string) => boolean): boolean {
  return TOUCH_QUERIES.some((q) => match(q));
}

/** Pure decision function, exported for tests: touch-capable OR narrow. */
export function matchesMobileMedia(match: (query: string) => boolean): boolean {
  return matchesTouchMedia(match) || match(MOBILE_WIDTH_QUERY);
}

function useMediaQueries(queries: readonly string[], decide: (match: (query: string) => boolean) => boolean): boolean {
  const [value, setValue] = useState(false);
  useEffect(() => {
    const match = (q: string) => window.matchMedia(q).matches;
    const update = () => setValue(decide(match));
    update();
    const mqs = queries.map((q) => window.matchMedia(q));
    const onChange = () => update();
    mqs.forEach((mq) => mq.addEventListener("change", onChange));
    return () => mqs.forEach((mq) => mq.removeEventListener("change", onChange));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return value;
}

/** True when the primary pointer is touch (coarse pointer or no hover). */
export function useIsTouch(): boolean {
  return useMediaQueries(TOUCH_QUERIES, matchesTouchMedia);
}

/** True when the device should get the mobile animation variants:
 * touch-capable, or a narrow (<=640px) viewport. */
export function useIsMobile(): boolean {
  return useMediaQueries([...TOUCH_QUERIES, MOBILE_WIDTH_QUERY], matchesMobileMedia);
}

// Live (non-React) checks for event handlers that run outside render —
// same shape as prefersReducedMotionNow() in useClientReducedMotion.ts.
export function isTouchNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return matchesTouchMedia((q) => window.matchMedia(q).matches);
}

export function isMobileNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return matchesMobileMedia((q) => window.matchMedia(q).matches);
}
