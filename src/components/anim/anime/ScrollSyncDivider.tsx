// ScrollSyncDivider — v8 item (7), anime.js Scroll Observer.
// A horizontal divider whose draw progress is synced to the scroll
// position: the line fills as the divider travels through the viewport
// and reverses if you scroll back up. Built on the INSTALLED animejs
// v5 API (verified from node_modules/animejs/dist/modules):
//   createDrawable(selector, start, end) -> DrawableSVGGeometry[]
//   animate(targets, { draw: "0 1", autoplay: false })
//   onScroll({ target, sync: true }) -> ScrollObserver, .link(anim)
//     (defaults from the installed source: enter "end start", leave
//     "start end" — the draw runs over the divider's full viewport
//     passage). Scroll Observer only observes — native scrolling is
//     untouched. This is the scroll-synced sibling of the GSAP DrawLine
//     (which plays once on reveal); the coordinator picks one per spot.
//
// Without JS, or under prefers-reduced-motion, no drawable is created
// and the line renders fully drawn.
"use client";
import { useEffect, useRef } from "react";
import { animate, createDrawable, onScroll } from "animejs";
import { useClientReducedMotion } from "../useClientReducedMotion";

export function ScrollSyncDivider({
  className,
  strokeWidth = 2,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  const reduce = useClientReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (reduce) return;
    const wrap = wrapRef.current;
    const line = lineRef.current;
    if (!wrap || !line) return;
    const [drawable] = createDrawable(line, 0, 0);
    const anim = animate(drawable, {
      draw: "0 1",
      duration: 1000,
      ease: "linear",
      autoplay: false,
    });
    const observer = onScroll({ target: wrap, sync: true });
    observer.link(anim);
    return () => {
      observer.revert();
      anim.revert();
      line.removeAttribute("stroke-dasharray");
      line.removeAttribute("stroke-dashoffset");
      line.removeAttribute("pathLength");
    };
  }, [reduce]);

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <svg viewBox="0 0 600 12" className="block h-auto w-full" preserveAspectRatio="none">
        <path
          ref={lineRef}
          d="M4 6 H596"
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="text-accent"
        />
      </svg>
    </div>
  );
}
