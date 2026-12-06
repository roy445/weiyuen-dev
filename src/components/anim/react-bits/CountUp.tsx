// CountUp — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The CountUp component,
// re-implemented for En.DEV. Using it inside this app is permitted;
// do not resell it as a kit.
//
// Animated number ticker: counts 0 → value once, when it scrolls into
// view (or on mount with startOnView={false}). SSR and the pre-JS paint
// show the FINAL value (never a "0" for a no-JS visitor); reduced
// motion shows the final value immediately. Values must be honest —
// pass counts computed from the database, never hardcoded numbers.
// Replaces the hand-rolled counters in NowStrip / the hero stats.
"use client";
import { useEffect, useState } from "react";
import { animate } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";

const EASE = [0.22, 1, 0.36, 1] as const;

function format(value: number, decimals: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function CountUp({
  value,
  decimals = 0,
  duration = 0.9,
  delay = 0,
  prefix = "",
  suffix = "",
  startOnView = true,
  className,
}: {
  value: number;
  /** Decimal places shown. */
  decimals?: number;
  /** Count duration in seconds. */
  duration?: number;
  /** Delay before the count starts, in seconds. */
  delay?: number;
  prefix?: string;
  suffix?: string;
  /** True (default): count once when scrolled into view. False: count on mount. */
  startOnView?: boolean;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.5);
  const [text, setText] = useState(() => format(value, decimals));

  useEffect(() => {
    if (reduce) {
      setText(format(value, decimals));
      return;
    }
    if (startOnView && !inView) return;
    const controls = animate(0, value, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v) => setText(format(v, decimals)),
    });
    return () => controls.stop();
  }, [value, decimals, duration, delay, reduce, inView, startOnView]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}
