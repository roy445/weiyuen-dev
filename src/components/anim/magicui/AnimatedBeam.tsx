// AnimatedBeam — adapted from Magic UI (magicuidesign/magicui, MIT).
// The Animated Beam component, re-implemented for En.DEV and recolored
// to the site tokens: the beam is antique amber-gold #D9A441 flowing
// along a faint neutral line. No other colours.
//
// An SVG beam flowing between two nodes: the coordinator passes refs
// to the container (positioned relative) and to the two elements to
// connect. The beam runs from the bottom-centre of `fromRef` to the
// top-centre of `toRef` along a cubic curve (use `curvature` to bow
// it). Positions are re-measured on resize via ResizeObserver. Under
// reduced motion only the static faint line renders — no flowing dash.
// Renders nothing until both nodes have been measured.
"use client";
import { useCallback, useEffect, useId, useState, type CSSProperties, type RefObject } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import styles from "../anim.module.css";

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  duration = 3,
  reverse = false,
  strokeWidth = 1.5,
  className,
  gradientStartColor = "#D9A441",
  gradientStopColor = "rgba(217, 164, 65, 0)",
}: {
  /** Ref to the relatively-positioned container the SVG overlays. */
  containerRef: RefObject<HTMLElement>;
  /** Ref to the node the beam starts from (its bottom-centre). */
  fromRef: RefObject<HTMLElement>;
  /** Ref to the node the beam ends at (its top-centre). */
  toRef: RefObject<HTMLElement>;
  /** Extra px bowed into the curve's control points. */
  curvature?: number;
  /** Seconds per beam pass. */
  duration?: number;
  /** Flow the beam from `to` back to `from`. */
  reverse?: boolean;
  strokeWidth?: number;
  className?: string;
  gradientStartColor?: string;
  gradientStopColor?: string;
}) {
  const reduce = useClientReducedMotion();
  const gradientId = useId();
  const [path, setPath] = useState("");

  const measure = useCallback(() => {
    const container = containerRef.current;
    const from = fromRef.current;
    const to = toRef.current;
    if (!container || !from || !to) return;
    const c = container.getBoundingClientRect();
    const f = from.getBoundingClientRect();
    const t = to.getBoundingClientRect();
    if (f.width === 0 || t.width === 0) return;
    const startX = f.left - c.left + f.width / 2;
    const startY = f.bottom - c.top;
    const endX = t.left - c.left + t.width / 2;
    const endY = t.top - c.top;
    const dy = Math.max(32, Math.abs(endY - startY) / 2) + curvature;
    setPath(`M ${startX} ${startY} C ${startX} ${startY + dy}, ${endX} ${endY - dy}, ${endX} ${endY}`);
  }, [containerRef, fromRef, toRef, curvature]);

  useEffect(() => {
    measure();
    const el = containerRef.current;
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && el) ro.observe(el);
    window.addEventListener("resize", measure);
    // Re-measure once layout/fonts have settled.
    const t = window.setTimeout(measure, 300);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      window.clearTimeout(t);
    };
  }, [measure, containerRef]);

  if (!path) return null;

  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className ?? ""}`}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={gradientStopColor} />
          <stop offset="50%" stopColor={gradientStartColor} />
          <stop offset="100%" stopColor={gradientStopColor} />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="rgb(var(--line))" strokeWidth={strokeWidth} strokeOpacity={0.7} />
      {reduce ? null : (
        <path
          d={path}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={`${styles.beamDash} ${reverse ? styles.beamReverse : ""}`}
          style={{ "--beam-duration": `${duration}s` } as CSSProperties}
        />
      )}
    </svg>
  );
}
