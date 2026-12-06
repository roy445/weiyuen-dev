// TimelineScrub — v8 item (6), GSAP ScrollTrigger.
// Scroll-scrubbed slide-in for timeline entries: each entry translates
// in from the left as it travels through the viewport, driven purely by
// the native scroll position. UNPINNED, translate-only — ScrollTrigger
// reads scroll, it never takes it over; no pin, no ScrollSmoother, no
// Lenis. Reduced-motion users get a calm page: the whole tween setup is
// gated behind gsap.matchMedia("(prefers-reduced-motion:
// no-preference)") (the tamle.site pattern noted in batch3a), so the
// entries simply render statically for them — and for anyone without JS
// the markup is untouched, fully visible.
//
// Mount: wrap the Timeline <ol> (or any list) — see the integration
// snippet in the v8 report. `itemSelector` defaults to "li".
"use client";
import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function TimelineScrub({
  children,
  className,
  itemSelector = "li",
  x = 28,
  start = "top 88%",
  end = "top 55%",
}: {
  children: ReactNode;
  className?: string;
  /** Selector for the entries to scrub in, scoped to this wrapper. */
  itemSelector?: string;
  /** Horizontal distance each entry travels, in px. */
  x?: number;
  /** ScrollTrigger start/end for each entry (viewport-relative). */
  start?: string;
  end?: string;
}) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const items = gsap.utils.toArray<HTMLElement>(itemSelector, scopeRef.current);
        items.forEach((item) => {
          gsap.fromTo(
            item,
            { x: -x, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: { trigger: item, start, end, scrub: true },
            }
          );
        });
      });
      return () => mm.revert();
    },
    { scope: scopeRef }
  );

  return (
    <div ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
