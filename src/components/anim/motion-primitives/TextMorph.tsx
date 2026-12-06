// TextMorph — motion-primitives "Text Morph" (MIT,
// ibelick/motion-primitives), recolored to the En.DEV tokens
// (2026-12-06, v8 animation batch).
//
// One word morphs into the next (rise + blur + fade, spring-driven)
// inside a sentence, e.g. the hero role line cycling through Wei's
// real roles. The words ALWAYS come from the caller — the site's own
// copy only. Grounded sources on this site:
//   - "Full-Stack" / "AI" — referralIntro in src/lib/i18n.ts
//     ("Full-Stack & AI Developer")
//   - "Product" — heroIntro ("web development, AI, and product
//     design") / "Product Design"
//   - "Student Independent Developer" — roleLine (the static kicker
//     already in the hero; do NOT duplicate it as a morph word)
// Never invent titles.
//
// SSR / no-JS: the first word is in the DOM from the first paint.
// Screen readers: the morphing word is aria-hidden; a visually hidden
// span lists every word once, so the rotation is never announced
// repeatedly (same convention as SkillMarquee in motion.tsx).
//
// Reduced motion: no interval, no AnimatePresence — the first word
// renders statically. The interval also pauses while the tab is
// hidden (document.visibilitychange) so it never races ahead.
"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";

const MORPH_SPRING = { type: "spring", stiffness: 350, damping: 30 } as const;

export function TextMorph({
  words,
  intervalMs = 2600,
  className,
}: {
  /** Real role words from the site's own copy (see header comment).
      At least one word; empty arrays render nothing. */
  words: string[];
  /** Time each word stays visible, in ms. Default 2600. */
  intervalMs?: number;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduce || words.length < 2) return;
    let id: number | undefined;
    const start = () => {
      window.clearInterval(id);
      id = window.setInterval(() => setIndex((i) => (i + 1) % words.length), intervalMs);
    };
    const onVisibility = () => {
      if (document.hidden) window.clearInterval(id);
      else start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce, words.length, intervalMs]);

  if (words.length === 0) return null;
  const word = words[index % words.length];

  if (reduce) {
    return (
      <span className={className}>
        {words[0]}
        <span className="sr-only"> ({words.join(" / ")})</span>
      </span>
    );
  }

  return (
    <span className={`relative inline-flex overflow-hidden align-bottom ${className ?? ""}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={word}
          aria-hidden
          initial={{ y: "70%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(4px)" }}
          transition={MORPH_SPRING}
          className="inline-block whitespace-nowrap"
        >
          {word}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{words.join(" / ")}</span>
    </span>
  );
}
