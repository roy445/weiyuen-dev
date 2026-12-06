// Page-transition state machine (redesign v8, Worker D, 2026-12-06).
//
// kentcdodds.com reference (batch 3a §3, GPL 3.0 — STUDY ONLY, no code
// copied): spring-physics UI animation + XState-style explicit states
// instead of ad-hoc animation flags. This file is OUR OWN implementation
// of that pattern: a tiny pure reducer with exactly three phases, so the
// transition can never be in two states at once and every transition is
// named. Pure TypeScript — no React, no DOM — so it is unit-testable in
// scripts/motion-v8-worker-d.test.ts without jsdom.
//
//   idle ──NAVIGATE──▶ exiting ──EXIT_DONE──▶ entering ──ENTER_DONE──▶ idle
//     ▲                                                              │
//     └──────────────── NAVIGATE (mid-flight: latest key wins) ─────┘
//
// - NAVIGATE to the key we already show (or are already heading to) is a
//   no-op — same-pathname re-renders (e.g. search-param changes that keep
//   the pathname) never replay the transition.
// - NAVIGATE mid-flight does NOT queue: it overwrites nextKey, so rapid
//   clicks land on the latest destination instead of playing a backlog.
// - EXIT_DONE with no pending key, or ENTER_DONE outside "entering", are
//   no-ops — stray timers can never corrupt the phase.
// - The exit is deliberately fast (120ms): the old page fades out while
//   the new page is already rendered by the router, so navigation never
//   feels held hostage by an animation. The enter is the spring
//   (600ms, sampled into CSS keyframes — see PageTransition.module.css).
//
// Timings are exported so PageTransition.tsx and the test share one
// source of truth instead of two magic numbers drifting apart.
export type PageTransitionPhase = "idle" | "exiting" | "entering";

export interface PageTransitionState {
  /** Phase of the machine. */
  phase: PageTransitionPhase;
  /** Key of the page currently (or most recently) shown. */
  currentKey: string;
  /** Key we are navigating to while exiting/entering; null when settled. */
  nextKey: string | null;
}

export type PageTransitionAction =
  | { type: "NAVIGATE"; key: string }
  | { type: "EXIT_DONE" }
  | { type: "ENTER_DONE" };

/** Fast fade-out of the outgoing page (ms). */
export const PAGE_TRANSITION_EXIT_MS = 120;
/** Spring enter of the incoming page (ms) — must match the
 *  `page-enter` keyframes duration in PageTransition.module.css. */
export const PAGE_TRANSITION_ENTER_MS = 600;

export function pageTransitionReducer(
  state: PageTransitionState,
  action: PageTransitionAction,
): PageTransitionState {
  switch (action.type) {
    case "NAVIGATE": {
      if (action.key === state.currentKey && state.nextKey === null) return state;
      if (action.key === state.nextKey) return state;
      if (state.phase === "idle") {
        return { phase: "exiting", currentKey: state.currentKey, nextKey: action.key };
      }
      // Mid-flight: latest destination wins, no queue.
      return { ...state, nextKey: action.key };
    }
    case "EXIT_DONE": {
      if (state.phase !== "exiting" || state.nextKey === null) return state;
      return { phase: "entering", currentKey: state.nextKey, nextKey: null };
    }
    case "ENTER_DONE": {
      if (state.phase !== "entering") return state;
      if (state.nextKey !== null) {
        return { phase: "exiting", currentKey: state.currentKey, nextKey: state.nextKey };
      }
      return { phase: "idle", currentKey: state.currentKey, nextKey: null };
    }
  }
}
