// DrawLine — v8 item (6), GSAP DrawSVG.
// An SVG stroke that draws itself once when it scrolls into view — the
// hero underline or a section divider that draws on reveal. DrawSVG is
// part of the free npm package (verified in the installed gsap 3.15.1:
// node_modules/gsap/DrawSVGPlugin.js ships under the "no-charge"
// standard license; GSAP 3.13+ made all plugins free).
//
// The line is fully drawn in the markup by default: no JS / reduced
// motion still shows a complete line, never a missing divider. The
// tween only runs under "(prefers-reduced-motion: no-preference)" via
// gsap.matchMedia. Colour is the site accent via currentColor +
// text-accent — no other accent colours.
"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin);

const PATHS = {
  // Gentle swoop, for under a heading.
  underline: { viewBox: "0 0 320 14", d: "M4 10 C 80 2, 240 2, 316 10" },
  // Straight rule, for between sections.
  divider: { viewBox: "0 0 600 12", d: "M4 6 H596" },
} as const;

export function DrawLine({
  className,
  variant = "divider",
  strokeWidth = 2,
  duration = 1.2,
}: {
  className?: string;
  /** "divider" is a straight rule; "underline" is a gentle swoop. */
  variant?: keyof typeof PATHS;
  strokeWidth?: number;
  /** Draw duration in seconds. */
  duration?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const { viewBox, d } = PATHS[variant];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          pathRef.current,
          { drawSVG: "0%" },
          {
            drawSVG: "100%",
            duration,
            ease: "power2.inOut",
            scrollTrigger: { trigger: wrapRef.current, start: "top 88%", once: true },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: wrapRef }
  );

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <svg viewBox={viewBox} className="block h-auto w-full" preserveAspectRatio="none">
        <path
          ref={pathRef}
          d={d}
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
