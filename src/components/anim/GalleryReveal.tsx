"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./GalleryReveal.module.css";
import { useClientReducedMotion } from "./useClientReducedMotion";

// Motion gallery reveals (redesign v8, Worker D, 2026-12-06).
//
// portfolio-website reference (batch 3a §5, license UNDECLARED —
// STUDY ONLY, no code copied): Motion-driven gallery reveals and
// project-detail transitions. This is OUR OWN implementation of that
// pattern, following the site's existing Reveal convention
// (src/components/motion.tsx): content is fully visible by default and
// the `.in` class only PLAYS an entrance once the element scrolls into
// view — if IntersectionObserver never fires (or JS fails), the images
// are still there. The project-detail enter/exit itself is handled by
// PageTransition (the state-machine wrapper in the locale layout), so
// this component only owns the in-page gallery reveals.
//
// Variants:
// - "cover": the FeaturedDeepDive cover — a top-to-bottom clip-path
//   wipe (700ms) with opacity. No scale/zoom: the detail page already
//   has a motion-safe hover zoom, and a second zoom would fight it.
// - "thumb": project-detail gallery thumbnails — a short fade + 12px
//   rise (550ms), staggered with `delay` (90ms steps, same as Stagger).
//
// Props:
// - children: the image container to reveal (real cover / project
//   images only — no placeholder art, no invented images).
// - variant: "cover" | "thumb" (default "thumb").
// - delay: entrance stagger in ms (default 0).
// - className: passthrough for layout classes.
export type GalleryRevealVariant = "cover" | "thumb";

export function GalleryReveal({
  children,
  variant = "thumb",
  delay = 0,
  className,
}: {
  children: ReactNode;
  variant?: GalleryRevealVariant;
  delay?: number;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); }
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (reduce) return <div className={className}>{children}</div>;
  const variantClass = variant === "cover" ? styles.cover : styles.thumb;
  return (
    <div
      ref={ref}
      className={`${variantClass} ${inView ? styles.in : ""} ${className ?? ""}`}
      style={{ "--gd": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
