// TapPress (redesign v9, Part 1 — mobile animations).
//
// Reference: motiondivision/motion (36,145★, MIT) — `whileTap` press
// feedback. The `motion` package is NOT installed; framer-motion
// ^11.3.0 already is, and it has the same whileTap/whileInView API,
// so this builds on framer-motion (the same call v8 made for
// motion-primitives).
//
// What it does: on mobile (useIsMobile) and only when reduced motion
// is off, the wrapped element squishes to 0.97 on press with a spring
// back, and fires a light haptic on touch pointer-down. The haptic is
// second — the scale is the feedback; a device without the Vibration
// API still shows the press.
//
// Desktop behaviour is EXACTLY v8: on a non-mobile device (or under
// reduced motion) this renders a bare fragment — no wrapper div, no
// motion, no handler — so the DOM is byte-identical to not using it.
"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useIsMobile } from "./useIsMobile";
import { useHaptics, type HapticKind } from "./useHaptics";
import { useClientReducedMotion } from "../useClientReducedMotion";

export function TapPress({
  children,
  className,
  scale = 0.97,
  haptic = "light",
}: {
  children: ReactNode;
  className?: string;
  /** Press scale on mobile (default 0.97 — visible, not a squish). */
  scale?: number;
  /** Haptic kind fired on touch pointer-down (default light). */
  haptic?: HapticKind;
}) {
  const reduce = useClientReducedMotion();
  const isMobile = useIsMobile();
  const { trigger } = useHaptics();

  // Desktop / reduced motion: no wrapper at all — v8 DOM untouched.
  if (reduce || !isMobile) return <>{children}</>;

  return (
    <motion.div
      className={className}
      whileTap={{ scale }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}
      onPointerDown={(e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") trigger(haptic);
      }}
    >
      {children}
    </motion.div>
  );
}
