// BlurText — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The BlurText component,
// re-implemented for En.DEV (no colour of its own). Using it inside
// this app is permitted; do not resell it as a kit.
//
// Word-by-word blur-in once the text scrolls into view: each word
// goes from blur(8px) + transparent to sharp. Same guarantees as
// SplitText — full text in the DOM from first paint, base state fully
// visible, plain text under reduced motion.
"use client";
import type { CSSProperties } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";
import styles from "../anim.module.css";

type Tag = "span" | "h1" | "h2" | "h3" | "p";

export function BlurText({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  staggerMs = 40,
  duration = 600,
}: {
  text: string;
  as?: Tag;
  className?: string;
  /** ms before the first word starts. */
  delay?: number;
  /** ms between words. */
  staggerMs?: number;
  /** Per-word animation duration in ms. */
  duration?: number;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.4);

  if (reduce) return <Tag className={className}>{text}</Tag>;

  const words = text.split(" ");
  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i}>
          <span
            aria-hidden="true"
            className={`${styles.blurU} ${inView ? styles.blurIn : ""}`}
            style={{ "--ad": `${delay + i * staggerMs}ms`, "--adur": `${duration}ms` } as CSSProperties}
          >
            {w}
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}
