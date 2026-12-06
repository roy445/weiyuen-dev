// Magnet — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The Magnet component,
// re-implemented for En.DEV and recolored to the site tokens (no colour
// of its own — it only moves its child). Using it inside this app is
// permitted; do not resell it as a kit.
//
// Upgrade of the site's current `Magnetic` (src/components/motion.tsx):
// spring-physics motion values instead of React state, so pointer moves
// never trigger a re-render, and a `padding` magnet zone so the pull
// starts before the cursor reaches the element. Mouse pointers only;
// touch and reduced motion get a plain static wrapper.
"use client";
import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { useClientReducedMotion } from "../useClientReducedMotion";

export function Magnet({
  children,
  strength = 0.35,
  padding = 32,
  disabled = false,
  className,
}: {
  children: ReactNode;
  /** 0–1: how far the element travels toward the cursor (fraction of the cursor's offset from centre). */
  strength?: number;
  /** px beyond the element's box where the magnetic pull still applies. */
  padding?: number;
  /** Force the static fallback (e.g. while a parent is animating). */
  disabled?: boolean;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 180, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 180, damping: 16, mass: 0.4 });

  if (reduce || disabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        // Outside the magnet zone: spring home instead of snapping.
        if (Math.abs(dx) > r.width / 2 + padding || Math.abs(dy) > r.height / 2 + padding) {
          x.set(0);
          y.set(0);
          return;
        }
        x.set(dx * strength);
        y.set(dy * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}
