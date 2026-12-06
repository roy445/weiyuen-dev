"use client";
import { useEffect, useRef, useState } from "react";
import {
  BrainCircuit,
  Code2,
  Database,
  Palette,
  Rocket,
  Server,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import styles from "./CategoryMark.module.css";
import { useClientReducedMotion } from "./useClientReducedMotion";

// Category mark for SkillsOverview (redesign v8, Worker D, 2026-12-06).
//
// LOTTIE DECISION — option (a), lightweight SVG/CSS art (preferred).
// The developer-portfolio reference (batch 3a §4, Apache 2.0) puts one
// Lottie illustration per skill category. Assessed against En.DEV:
//   - Lottie needs the `lottie-web` runtime dep plus one real JSON art
//     asset per category (7 categories). No such art exists for these
//     categories; anything stock or generated would be decorative
//     filler, which the site forbids — the art must be real and
//     meaningful, and a generic looping illustration next to a skill
//     list is decoration, not information.
//   - The transferable idea is "a distinct visual mark per category",
//     not the Lottie runtime. This component delivers it with zero new
//     deps: the category's own semantic icon (lucide, already a
//     dependency) in a 34px token-coloured frame, with the amber
//     hairline frame drawing itself in (stroke-dashoffset) once the
//     mark scrolls into view.
//   - NEVER a proficiency bar/percentage: the reference's bars are
//     explicitly forbidden (invented proficiency levels). This mark
//     carries no level information at all — it identifies the category,
//     nothing more.
//   - Option (b) — one small Lottie with a real asset — was rejected
//     for the same reason: there is no real, meaningful Lottie asset
//     for any category, so (b) would still be filler. No dep to install.
//
// Props:
// - category: the real skill-category slug from scripts/seed.ts
//   (skillCats): frontend | backend | database | ai | uiux |
//   deployment | tools. Unknown slugs fall back to Code2 — never
//   render nothing.
// - className: passthrough for layout classes.
//
// The mark is decorative (aria-hidden): the category heading next to
// it already names the category for screen readers.
export const CATEGORY_MARK_ICONS: Record<string, LucideIcon> = {
  frontend: Code2,
  uiux: Palette,
  backend: Server,
  database: Database,
  ai: BrainCircuit,
  deployment: Rocket,
  tools: Wrench,
};

export function CategoryMark({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const Icon = CATEGORY_MARK_ICONS[category] ?? Code2;
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`${styles.mark} ${!reduce && inView ? styles.in : ""} ${className ?? ""}`}
    >
      <svg className={styles.frame} viewBox="0 0 34 34" aria-hidden="true">
        <rect x="1" y="1" width="32" height="32" rx="8" />
      </svg>
      <Icon size={17} aria-hidden="true" />
    </span>
  );
}
