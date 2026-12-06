"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import styles from "./PageTransition.module.css";

// Route transition (redesign v4, 2026-12-06) — restraint (#7): a fast
// fade/slide only, ~250ms, keyed by pathname so it replays on navigation.
//
// Deliberately NOT framer-motion AnimatePresence: in the Next 14 App
// Router, layouts do not unmount on navigation, so AnimatePresence exit
// animations around layout children never fire — it would add a fragile
// wrapper for zero exit benefit. The CSS-only mount fade (same proven
// pattern as the existing PageFade in motion.tsx, faster at 250ms) is
// the correct restrained choice; content is never pre-hidden by JS, so
// if JS fails the page still renders. Reduced motion: no transition at
// all (SSR-safe hook below + a media query in the CSS module as a second
// layer).
//
// No Lenis, no scroll hijacking, no preventDefault — native scrolling
// only; scroll position is untouched (this animates only opacity and
// transform of the incoming page).
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  if (reduce) return <>{children}</>;
  return <div key={pathname} className={styles.transition}>{children}</div>;
}
