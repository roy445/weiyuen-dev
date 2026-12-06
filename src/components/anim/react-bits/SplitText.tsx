// SplitText — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The SplitText component,
// re-implemented for En.DEV (no colour of its own — it reveals the
// text the caller styles). Using it inside this app is permitted;
// do not resell it as a kit.
//
// Char- or word-by-word reveal once the text scrolls into view. The
// full text is in the DOM from the first paint (SSR shows the final
// heading); the entrance only plays after IntersectionObserver fires.
// Base state is fully visible, so a failed observer still shows the
// text. Reduced motion renders the plain text with no spans at all.
// CJK text has no spaces, so word mode reveals it as one unit —
// correct behaviour, not a bug (same note as StaggerHeadline).
"use client";
import type { CSSProperties, ReactNode } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";
import styles from "../anim.module.css";

type Tag = "span" | "h1" | "h2" | "h3" | "p";

export function SplitText({
  text,
  as: Tag = "span",
  className,
  splitBy = "chars",
  delay = 0,
  staggerMs = 30,
  from = "bottom",
  duration = 600,
}: {
  text: string;
  as?: Tag;
  className?: string;
  /** "chars" for a letter-by-letter decode-style reveal, "words" for a calmer headline reveal. */
  splitBy?: "chars" | "words";
  /** ms before the first unit starts. */
  delay?: number;
  /** ms between units. */
  staggerMs?: number;
  /** Direction each unit rises in from. */
  from?: "bottom" | "left" | "top";
  /** Per-unit animation duration in ms. */
  duration?: number;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.4);

  if (reduce) return <Tag className={className}>{text}</Tag>;

  const units = splitBy === "words" ? text.split(" ") : [...text];
  const inClass = from === "left" ? styles.inLeft : from === "top" ? styles.inTop : styles.inBottom;
  let i = -1;
  const nodes: ReactNode[] = [];
  for (const unit of units) {
    i += 1;
    // Spaces have no width inside an inline-block span — render them
    // as plain non-breaking spaces between units instead.
    if (unit === " " || unit === "") {
      nodes.push("\u00A0");
      continue;
    }
    nodes.push(
      <span
        key={i}
        aria-hidden="true"
        className={`${styles.u} ${inView ? inClass : ""}`}
        style={{ "--ad": `${delay + i * staggerMs}ms`, "--adur": `${duration}ms` } as CSSProperties}
      >
        {unit}
      </span>,
    );
    if (splitBy === "words" && i < units.length - 1) nodes.push(" ");
  }

  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {nodes}
    </Tag>
  );
}
