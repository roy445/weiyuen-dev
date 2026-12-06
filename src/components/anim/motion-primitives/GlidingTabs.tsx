// GlidingTabs — motion-primitives "Tabs" (MIT, ibelick/motion-primitives),
// recolored to the En.DEV tokens (2026-12-06, v8 animation batch).
//
// An animated pill glides between tabs with a framer-motion spring
// (shared `layoutId`), instead of the pill jumping. The active tab is
// ALSO marked by aria-selected + amber text, so the state is never
// conveyed by motion alone.
//
// Controlled component: the parent owns the active tab id and renders
// the active tab's content below. Intended mount: SkillsOverview's
// category filter (51 real skills grouped by their real DB category —
// the tabs themselves come from that data, never hardcoded).
//
// Reduced motion: the pill renders as a plain static span (no layout
// animation, no spring). Keyboard: Left/Right/Home/End move between
// tabs, following the WAI-ARIA tabs pattern.
"use client";
import { useRef } from "react";
import { motion } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";

export type GlidingTab = {
  /** Stable id — the value passed to onChange and compared to activeId. */
  id: string;
  /** Visible label (real category name from the DB). */
  label: string;
  /** Optional honest count, e.g. the number of skills in the category. */
  count?: number;
};

const PILL_SPRING = { type: "spring", stiffness: 500, damping: 38, mass: 0.6 } as const;

export function GlidingTabs({
  tabs,
  activeId,
  onChange,
  ariaLabel,
  layoutId = "mp-gliding-pill",
  className,
}: {
  tabs: GlidingTab[];
  activeId: string;
  onChange: (id: string) => void;
  /** Accessible name for the tablist, e.g. "Filter skills by category". */
  ariaLabel?: string;
  /** Shared layoutId for the gliding pill. Override if two GlidingTabs
      ever render on one page (layoutIds must be unique per page). */
  layoutId?: string;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  if (tabs.length === 0) return null;
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === activeId));

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    buttonRefs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap gap-1 rounded-full border border-line bg-card p-1 ${className ?? ""}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); focusTab(activeIndex + 1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); focusTab(activeIndex - 1); }
        else if (e.key === "Home") { e.preventDefault(); focusTab(0); }
        else if (e.key === "End") { e.preventDefault(); focusTab(tabs.length - 1); }
      }}
    >
      {tabs.map((tab, i) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => { buttonRefs.current[i] = el; }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
              active ? "text-accent" : "text-muted hover:text-ink"
            }`}
          >
            {active ? (
              reduce ? (
                // Static pill under reduced motion — same position and
                // look, zero animation.
                <span aria-hidden className="absolute inset-0 rounded-full border border-accent/40 bg-accent/15" />
              ) : (
                <motion.span
                  aria-hidden
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-full border border-accent/40 bg-accent/15"
                  transition={PILL_SPRING}
                />
              )
            ) : null}
            <span className="relative">
              {tab.label}
              {typeof tab.count === "number" ? <span className="ml-1.5 text-xs opacity-80">· {tab.count}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
