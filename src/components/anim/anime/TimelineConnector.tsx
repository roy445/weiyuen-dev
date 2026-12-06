// TimelineConnector — v8 item (7), anime.js SVG draw.
// A vertical connector line with a node dot per publish date that draws
// itself as you scroll — the anime.js counterpart to the Timeline's
// static border. Built on the INSTALLED animejs v5 API (verified from
// node_modules/animejs/dist/modules, NOT v3/v4 tutorials):
//   createDrawable(selector, start, end) -> DrawableSVGGeometry[]
//     (proxy whose `draw` attribute ("0 1") drives stroke-dasharray)
//   createTimeline({ autoplay: false }) + .add(targets, params, pos)
//   onScroll({ target, sync: true }) -> ScrollObserver, .link(timeline)
//     (defaults, from the installed source: enter "end start", leave
//     "start end" — the draw runs while the connector travels through
//     the viewport; sync seeks the linked timeline to the scroll
//     progress). Scroll Observer only observes — native scrolling is
//     untouched, no hijacking.
//
// The line starts hidden ONLY once createDrawable runs (it sets
// draw "0 0" on creation); without JS, or under prefers-reduced-motion,
// no drawable is created and the line renders fully drawn. The dots are
// static markers (always visible) — only the line is animated.
"use client";
import { useEffect, useRef } from "react";
import { createDrawable, createTimeline, onScroll } from "animejs";
import { useClientReducedMotion } from "../useClientReducedMotion";

export function TimelineConnector({
  className,
  nodePositions = [0.3, 0.7],
  label = "Timeline connector",
}: {
  className?: string;
  /** Fractions (0–1) down the line where the node dots sit. */
  nodePositions?: number[];
  label?: string;
}) {
  const reduce = useClientReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (reduce) return;
    const wrap = wrapRef.current;
    const line = lineRef.current;
    if (!wrap || !line) return;
    // Draw the line 0 -> 1 over the scroll passage; autoplay off so the
    // ScrollObserver owns playback. The dots are deliberately NOT in
    // the timeline — they stay visible as static markers.
    const [drawable] = createDrawable(line, 0, 0);
    const tl = createTimeline({ autoplay: false });
    tl.add(drawable, { draw: "0 1", duration: 1000, ease: "inOutQuad" }, 0);
    tl.seek(0);
    const observer = onScroll({ target: wrap, sync: true });
    observer.link(tl);
    return () => {
      observer.revert();
      tl.revert();
      // createDrawable set pathLength/dasharray on the element; restore
      // the plain line so unmount leaves no half-drawn stroke behind.
      line.removeAttribute("stroke-dasharray");
      line.removeAttribute("stroke-dashoffset");
      line.removeAttribute("pathLength");
    };
  }, [reduce]);

  // viewBox height 480; line runs 6 -> 474 so the end caps stay inside.
  const y = (f: number) => 6 + Math.min(1, Math.max(0, f)) * (474 - 6);
  return (
    <div ref={wrapRef} className={className} role="img" aria-label={label}>
      <svg viewBox="0 0 24 480" className="block h-full w-6" aria-hidden="true">
        <path
          ref={lineRef}
          d="M12 6 V474"
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          className="stroke-accent"
        />
        {nodePositions.map((f, i) => (
          <circle
            key={i}
            cx={12}
            cy={y(f)}
            r={5}
            strokeWidth={2}
            className="fill-paper stroke-accent"
          />
        ))}
      </svg>
    </div>
  );
}
