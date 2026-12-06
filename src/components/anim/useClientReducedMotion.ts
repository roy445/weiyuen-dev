// Shared SSR-safe reduced-motion hook for the v8 animation batch
// (motion-primitives + nprogress, 2026-12-06).
//
// This is the same pattern as the private `useClientReducedMotion` in
// src/components/motion.tsx, duplicated here because that hook is
// module-private and this batch creates NEW files only (no edits to
// existing files). The coordinator may consolidate the two later.
//
// Why not framer-motion's useReducedMotion(): it returns null on the
// server and the real value on the client, so branching on it during
// render causes React hydration errors for reduced-motion users
// (found by the 2026-12-06 real-browser verification). This hook
// renders identically on server and client (false), then flips after
// mount if the user prefers reduced motion. The CSS kill-switch in
// globals.css already handles CSS animations immediately; this only
// gates the JS-driven ones.
"use client";
import { useEffect, useState } from "react";

export function useClientReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

// Live (non-React) check for event handlers and helpers that run
// outside render — e.g. the NProgress start/done helpers called from
// ContactForm's submit handler. Reads the media query at call time,
// so it is always current even before any component has mounted.
export function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
