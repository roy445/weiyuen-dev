"use client";
import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import styles from "./PageTransition.module.css";
import { useClientReducedMotion } from "./anim/useClientReducedMotion";
import {
  pageTransitionReducer,
  PAGE_TRANSITION_EXIT_MS,
  PAGE_TRANSITION_ENTER_MS,
} from "./anim/pageTransitionMachine";

// Route transition (redesign v8, Worker D, 2026-12-06) — replaces the
// v4 ad-hoc mount fade with an explicit state machine + spring physics
// (kentcdodds.com reference, batch 3a §3 — pattern studied only, no code
// copied; En.DEV is not GPL). The machine lives in
// src/components/anim/pageTransitionMachine.ts: idle → exiting →
// entering → idle, with NAVIGATE / EXIT_DONE / ENTER_DONE as the only
// transitions. Locale switches and project-detail enter/exit all flow
// through this one wrapper (mounted in src/app/[locale]/layout.tsx),
// because every route change is a pathname change.
//
// Why CSS keyframes, not a framer-motion spring: the enter must play
// even if JS fails or hydration is slow — content is never pre-hidden
// by JS (site rule since v2). So the spring is SAMPLED into keyframes:
// an underdamped spring (ζ=0.7, ω₀=13.5 rad/s, 10px rise, ~0.46px
// overshoot at 55%) computed offline and written out as 5% keyframe
// stops in PageTransition.module.css. Same physics, zero JS dependency.
//
// The exit is a fast 120ms fade of the STALE page: the component keeps
// the previous children rendered while phase === "exiting" and swaps to
// the router's new children only on EXIT_DONE, so there is a real exit
// (v4 had enter-only). No AnimatePresence: App Router layouts do not
// unmount on navigation, so exit animations around layout children
// never fire — the machine + stale-children swap is the correct
// restrained replacement.
//
// Reduced motion: the wrapper returns the children bare (SSR-safe hook
// below + a media query in the CSS module as a second layer).
//
// No Lenis, no scroll hijacking, no preventDefault — native scrolling
// only; scroll position is untouched (this animates only opacity and
// transform of the incoming/outgoing page).
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const reduce = useClientReducedMotion();
  const [state, dispatch] = useReducer(pageTransitionReducer, {
    phase: "entering",
    currentKey: pathname,
    nextKey: null,
  });
  // Latest children from the router (always the NEW page); the stale
  // page is kept in `shownChildren` until the exit finishes.
  const latestChildren = useRef(children);
  latestChildren.current = children;
  const [shownChildren, setShownChildren] = useState(children);

  useEffect(() => {
    dispatch({ type: "NAVIGATE", key: pathname });
  }, [pathname]);

  // Exit timer: swap to the new page once the fade-out has played.
  useEffect(() => {
    if (state.phase !== "exiting") return;
    const id = window.setTimeout(() => {
      setShownChildren(latestChildren.current);
      dispatch({ type: "EXIT_DONE" });
    }, PAGE_TRANSITION_EXIT_MS);
    return () => window.clearTimeout(id);
  }, [state.phase]);

  // Safety net: if the enter animationend never fires (e.g. the tab was
  // hidden mid-animation), settle anyway instead of staying "entering".
  useEffect(() => {
    if (state.phase !== "entering") return;
    const id = window.setTimeout(
      () => dispatch({ type: "ENTER_DONE" }),
      PAGE_TRANSITION_ENTER_MS + 150,
    );
    return () => window.clearTimeout(id);
  }, [state.phase]);

  if (reduce) return <>{children}</>;
  if (state.phase === "exiting") {
    return <div className={styles.exit}>{shownChildren}</div>;
  }
  if (state.phase === "entering") {
    return (
      <div
        key={state.currentKey}
        className={styles.enter}
        // Guard: descendant entrances (Reveal, word-in, …) bubble their
        // animationend up here — only the wrapper's own page-enter
        // ending settles the machine, otherwise the enter would be cut
        // short the moment any child animation finishes.
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget) dispatch({ type: "ENTER_DONE" });
        }}
      >
        {shownChildren}
      </div>
    );
  }
  return <div key={state.currentKey}>{shownChildren}</div>;
}
