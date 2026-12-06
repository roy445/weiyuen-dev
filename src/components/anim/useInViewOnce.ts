// Shared one-shot IntersectionObserver hook for the v8 animation batch
// (react-bits + magicui, 2026-12-06).
//
// Same pattern as the private `useInViewOnce` in src/components/motion.tsx,
// duplicated here because this batch creates NEW files only (no edits to
// existing files). The coordinator may consolidate later.
//
// Guarantees: content is visible by default — the hook only reports
// whether the element has entered the viewport, so a missing/failed
// IntersectionObserver still shows the content (callers must render the
// final state until `inView` flips, never pre-hide).
"use client";
import { useEffect, useRef, useState, type RefObject } from "react";

export function useInViewOnce<T extends HTMLElement>(
  threshold = 0.15,
  rootMargin = "0px 0px -40px 0px",
): { ref: RefObject<T>; inView: boolean } {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, rootMargin]);
  return { ref, inView };
}
