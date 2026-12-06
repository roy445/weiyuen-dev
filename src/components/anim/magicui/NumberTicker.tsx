// NumberTicker — adapted from Magic UI (magicuidesign/magicui, MIT).
// The Number Ticker component, re-implemented for En.DEV and recolored
// to the site tokens (it renders the caller's text colour; digits use
// tabular figures so the width never jumps).
//
// Rolling-digit counter: each digit is a 0–9 column that rolls to its
// target once the number scrolls into view (or on mount with
// startOnView={false}). Non-digit characters (grouping commas, decimal
// point) render statically. SSR and the pre-JS paint show the FINAL
// value; reduced motion shows the final value immediately. Values must
// be honest — pass counts computed from the database, never hardcoded
// numbers. Direct upgrade of the NowStrip / hero stat counters.
"use client";
import { useEffect, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";

const EASE = [0.22, 1, 0.36, 1] as const;

function format(value: number, decimals: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function DigitColumn({
  digit,
  active,
  duration,
  delay,
}: {
  digit: number;
  active: boolean;
  duration: number;
  delay: number;
}) {
  const mv = useMotionValue(0);
  const y = useTransform(mv, (v) => `-${v}em`);
  useEffect(() => {
    if (!active) return;
    const controls = animate(mv, digit, { duration, delay, ease: EASE });
    return () => controls.stop();
  }, [digit, active, duration, delay, mv]);
  return (
    <span aria-hidden="true" className="inline-block h-[1em] overflow-hidden align-top">
      <motion.span className="flex flex-col" style={{ y }}>
        {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <span key={d} className="block h-[1em] leading-[1em]">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function NumberTicker({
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
  /** Roll duration in seconds. */
  duration?: number;
  /** Delay before the roll starts, in seconds. */
  delay?: number;
  prefix?: string;
  suffix?: string;
  /** True (default): roll once when scrolled into view. False: roll on mount. */
  startOnView?: boolean;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.5);
  // SSR-safe: the first paint (and any no-JS visitor) shows the plain
  // final value. The rolling columns only mount after hydration, so a
  // digit column can never SSR as "0" for a real count.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const formatted = format(value, decimals);

  if (!mounted || reduce) {
    return (
      <span ref={ref} className={`tabular-nums ${className ?? ""}`}>
        {prefix}
        {formatted}
        {suffix}
      </span>
    );
  }

  const active = startOnView ? inView : true;
  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`} aria-label={`${prefix}${formatted}${suffix}`}>
      {prefix}
      {[...formatted].map((ch, i) =>
        /\d/.test(ch) ? (
          <DigitColumn key={i} digit={Number(ch)} active={active} duration={duration} delay={delay} />
        ) : (
          <span key={i} aria-hidden="true">
            {ch}
          </span>
        ),
      )}
      {suffix}
    </span>
  );
}
