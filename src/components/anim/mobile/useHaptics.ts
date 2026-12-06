// Haptics (redesign v9, Part 1 — mobile animations).
//
// Reference: lochie/web-haptics (2,866★, MIT) — Vibration-API haptics
// for tap feedback. DECISION: the dependency was REFUSED (see
// redesign-v9-part1-mobile.md §3). web-haptics is a thin wrapper around
// navigator.vibrate with zero dependencies of its own; what En.DEV
// needs is ~40 lines including its own reduced-motion gate and SSR
// safety, and owning those lines keeps the haptic behaviour next to the
// reduced-motion rule instead of inside a third-party hook.
//
// Rules, same as the reference:
//  - Haptics are an ENHANCEMENT ONLY. Every tap already has visible
//    feedback first (press scale / ripple / amber state); a haptic must
//    never be the only feedback, and no state is ever gated on one
//    firing.
//  - Silently no-ops where the Vibration API is absent (desktop,
//    older iOS) — triggerHaptic returns false and the caller carries on.
//  - OFF under prefers-reduced-motion (live check at call time, so it
//    is always current even before any component has mounted).
"use client";
import { useEffect, useState } from "react";
import { prefersReducedMotionNow } from "../useClientReducedMotion";

export type HapticKind = "light" | "medium" | "heavy" | "selection" | "success" | "error";

/** Vibration pattern per kind (ms; arrays are vibrate-pause-vibrate).
 * Kept short on purpose: a tap should feel like a tap, not a buzz. */
export function hapticPattern(kind: HapticKind): number | number[] {
  switch (kind) {
    case "light":
      return 12;
    case "medium":
      return 25;
    case "heavy":
      return 45;
    case "selection":
      return 8;
    case "success":
      return [12, 40, 12];
    case "error":
      return [30, 60, 30];
  }
}

/** Fire one haptic. Returns true only when a vibration was actually
 * requested. Safe to call anywhere (event handlers, effects): no-ops
 * on the server, on devices without the API, and under reduced motion. */
export function triggerHaptic(kind: HapticKind): boolean {
  if (prefersReducedMotionNow()) return false;
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return false;
    return navigator.vibrate(hapticPattern(kind));
  } catch {
    return false;
  }
}

export function useHaptics(): { trigger: (kind: HapticKind) => boolean; supported: boolean } {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof navigator !== "undefined" && typeof navigator.vibrate === "function");
  }, []);
  return { trigger: triggerHaptic, supported };
}
