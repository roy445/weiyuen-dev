// MaskedReveal — v8 item (5), shadcn-portfolio reference.
// Framer Motion masked word/line staggered hero reveal: each word rises
// out of an overflow-hidden mask, 70ms apart. The complement/alternative
// to the existing DecodeText hero entrance (motion.tsx) — same text, a
// different entrance. Uses Framer Motion variants (already installed);
// the Lenis smooth-scroll from that reference is NOT adopted.
//
// Safety (same rules as motion.tsx): the full text is in the DOM from
// the first paint (SSR shows the final heading, aria-label carries it
// for screen readers, word spans are aria-hidden); the entrance only
// plays once the heading is in view; if IntersectionObserver is
// unavailable the hook reports in-view immediately, so content is never
// left hidden; under prefers-reduced-motion it is just the plain
// heading. CJK text has no spaces, so it reveals as one word — correct
// behaviour, not a bug.
"use client";
import { motion } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";
import { useIsMobile } from "../mobile/useIsMobile";

const EASE = [0.22, 1, 0.36, 1] as const;

export function MaskedReveal({
  text,
  className,
  as: Tag = "h2",
  accent,
  delay = 0,
  staggerMs = 70,
}: {
  text: string;
  className?: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  /** Trailing substring rendered in the accent colour (e.g. ".DEV"). */
  accent?: string;
  /** Delay before the first word rises, in ms. */
  delay?: number;
  /** Gap between words, in ms. */
  staggerMs?: number;
}) {
  const reduce = useClientReducedMotion();
  const isMobile = useIsMobile();
  const { ref, inView } = useInViewOnce<HTMLHeadingElement>(0.3);
  if (reduce) return <Tag className={className}>{text}</Tag>;
  // Redesign v9, Part 1: on mobile the words rise slower and further
  // apart (100ms stagger, 0.8s duration — the desktop 70ms/0.7s reads
  // as one block on a narrow screen). Desktop keeps the v8 values.
  const mobileStaggerMs = isMobile ? 100 : staggerMs;
  const mobileDuration = isMobile ? 0.8 : 0.7;
  const words = text.split(" ");
  const accentAt = accent ? text.indexOf(accent) : -1;
  // Character offset where the accent substring starts, so a word that
  // contains the accent boundary is still coloured correctly.
  let offset = 0;
  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {words.map((w, i) => {
        const start = offset;
        offset += w.length + 1;
        const inAccent = accentAt >= 0 && start >= accentAt;
        return (
          <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
            <motion.span
              className={`inline-block will-change-transform ${inAccent ? "text-accent" : ""}`}
              initial="hidden"
              animate={inView ? "visible" : "hidden"}
              variants={{
                hidden: { y: "110%", opacity: 0 },
                visible: { y: "0%", opacity: 1 },
              }}
              transition={{ duration: mobileDuration, ease: EASE, delay: (delay + i * mobileStaggerMs) / 1000 }}
            >
              {w}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}
