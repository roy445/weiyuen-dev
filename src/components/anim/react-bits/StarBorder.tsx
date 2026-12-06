// StarBorder — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The StarBorder component,
// re-implemented for En.DEV and recolored to the site tokens: the
// rotating gradient is antique amber-gold #D9A441 on the neutral line
// colour, nothing else. Using it inside this app is permitted —
// do not resell it as a kit.
//
// An animated gradient border around any card: a 1px conic gradient
// (amber ↔ line) slowly rotating around the edge. The inner panel is
// the site card colour so the border reads against any background.
// Under reduced motion the rotation freezes to a static amber gradient
// border (CSS kill-switch in anim.module.css). Give the outer element
// the radius you want (e.g. "rounded-2xl") — the inner panel inherits it.
"use client";
import type { CSSProperties, ReactNode } from "react";
import styles from "../anim.module.css";

export function StarBorder({
  children,
  className,
  innerClassName,
  speed = 6,
  thickness = 1,
}: {
  children: ReactNode;
  /** Outer classes — include the radius here, e.g. "rounded-2xl". */
  className?: string;
  /** Extra classes on the inner panel (its default background is bg-card). */
  innerClassName?: string;
  /** Seconds per full rotation of the gradient. */
  speed?: number;
  /** Border thickness in px. */
  thickness?: number;
}) {
  return (
    <div
      className={`${styles.starBorder} ${className ?? ""}`}
      style={{ "--sb-speed": `${speed}s`, "--sb-thickness": `${thickness}px` } as CSSProperties}
    >
      <div className={`${styles.starBorderInner} ${innerClassName ?? ""}`}>{children}</div>
    </div>
  );
}
