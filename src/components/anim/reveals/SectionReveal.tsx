// SectionReveal — v8 item (5), shadcn-portfolio reference.
// Framer Motion section reveal: a gentle fade + rise once, when the
// section enters the viewport (the `whileInView` variant pattern, built
// on the site's own useInViewOnce hook instead of framer's whileInView
// so an unavailable IntersectionObserver still shows the content).
// Replaces/augments the CSS-only Reveal in motion.tsx where a spring /
// eased entrance is wanted; same visible-by-default and reduced-motion
// rules. Under prefers-reduced-motion it is a plain div.
"use client";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useInViewOnce } from "../useInViewOnce";

const EASE = [0.22, 1, 0.36, 1] as const;

export function SectionReveal({
  children,
  className,
  delay = 0,
  y = 24,
}: {
  children: ReactNode;
  className?: string;
  /** Delay before the reveal starts, in seconds. */
  delay?: number;
  /** Rise distance in px. */
  y?: number;
}) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLDivElement>(0.15);
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y }}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}
