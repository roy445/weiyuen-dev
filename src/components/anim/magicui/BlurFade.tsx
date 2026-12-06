// BlurFade — adapted from Magic UI (magicuidesign/magicui, MIT).
// The Blur Fade component, re-implemented for En.DEV.
//
// Staggered blur-in section entrance: children fade in from blur(6px)
// + a small vertical offset once they scroll into view. Stagger a
// group by passing delay={i * 90} per item. Same guarantees as the
// site's Reveal — content is fully visible by default (the entrance
// only plays after IntersectionObserver fires), and reduced motion
// renders the children plainly with no wrapper animation.
"use client";
import type { CSSProperties, ReactNode } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";
import styles from "../anim.module.css";

export function BlurFade({
  children,
  className,
  delay = 0,
  yOffset = 8,
  duration = 600,
}: {
  children: ReactNode;
  className?: string;
  /** ms before the entrance starts (stagger siblings with delay={i * 90}). */
  delay?: number;
  /** px the content rises from. */
  yOffset?: number;
  /** Entrance duration in ms. */
  duration?: number;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLDivElement>(0.1);

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <div
      ref={ref}
      className={`${styles.fadeWrap} ${inView ? styles.fadeWrapIn : ""} ${className ?? ""}`}
      style={{ "--ad": `${delay}ms`, "--adur": `${duration}ms`, "--fy": `${yOffset}px` } as CSSProperties}
    >
      {children}
    </div>
  );
}
