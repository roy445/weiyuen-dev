// Marquee — adapted from Magic UI (magicuidesign/magicui, MIT).
// The Marquee component, re-implemented for En.DEV.
//
// Seamless looping strip in four variants: left / right / up / down,
// with pause-on-hover (and pause on focus-within). The track holds
// exactly two copies of the children (repeat={2}, the default) and
// translates -50% per loop — with any other repeat the loop is NOT
// seamless, so keep the default unless you restyle the track.
// Only feed it content that already exists elsewhere on the page
// (e.g. the real skill names, already listed in SkillsOverview and
// the keyboard): the first copy is exposed to screen readers and the
// rest are aria-hidden, and under prefers-reduced-motion the whole
// marquee is hidden (same convention as the site's SkillMarquee).
"use client";
import type { CSSProperties, ReactNode } from "react";
import styles from "../anim.module.css";

export function Marquee({
  children,
  className,
  direction = "left",
  speed = 40,
  pauseOnHover = true,
  repeat = 2,
}: {
  children: ReactNode;
  className?: string;
  /** Flow direction. "left"/"right" is horizontal, "up"/"down" is vertical (give the wrapper a fixed height). */
  direction?: "left" | "right" | "up" | "down";
  /** Seconds per full loop. */
  speed?: number;
  /** Pause the loop while hovered or focused within. */
  pauseOnHover?: boolean;
  /** Copies of the children in the track — keep 2 for a seamless loop. */
  repeat?: number;
}) {
  const vertical = direction === "up" || direction === "down";
  const reverse = direction === "right" || direction === "down";
  const trackClass = vertical ? styles.mqTrackY : styles.mqTrackX;
  const copies = Array.from({ length: Math.max(1, repeat) }, (_, i) => i);
  return (
    <div className={`${styles.mq} ${pauseOnHover ? styles.mqPause : ""} ${className ?? ""}`}>
      <div
        className={`${trackClass} ${reverse ? styles.mqReverse : ""}`}
        style={{ "--mq-speed": `${speed}s` } as CSSProperties}
      >
        {copies.map((i) => (
          // Each copy carries its own trailing padding (pr-8 / pb-8) so
          // the seam between copies matches the internal gap-8 — the
          // track itself has NO gap, so -50% lands exactly on a copy
          // boundary and the loop is seamless.
          <div key={i} aria-hidden={i > 0} className={vertical ? "flex shrink-0 flex-col gap-8 pb-8" : "flex shrink-0 items-center gap-8 pr-8"}>
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
