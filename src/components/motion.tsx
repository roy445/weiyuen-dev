"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useMotionValue, useTransform, animate } from "framer-motion";
import { usePathname } from "next/navigation";

// Shared cute-motion primitives (springy, gentle-bouncy). All of them render
// plainly (no motion) when the user prefers reduced motion.

const SPRING = { type: "spring", stiffness: 260, damping: 22 } as const;
const EASE = [0.22, 1, 0.36, 1] as const;

export function Reveal({ children, delay = 0, y = 16, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ ...SPRING, delay }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={{ hidden: { opacity: 0, y: 18, scale: 0.98 }, show: { opacity: 1, y: 0, scale: 1, transition: { ...SPRING } } }}
    >
      {children}
    </motion.div>
  );
}

// Soft pop-in on navigation (keyed by pathname). Mount-only.
export function PageFade({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const pathname = usePathname();
  if (reduce) return <>{children}</>;
  return (
    <motion.div key={pathname} initial={{ opacity: 0, y: 10, scale: 0.995 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
      {children}
    </motion.div>
  );
}

// Gentle press feedback for buttons / tappable cards: squishes slightly on
// tap, springs back. Renders as a plain wrapper under reduced motion.
export function Squish({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
      {children}
    </motion.div>
  );
}

// Animated count-up for dashboard stats. Static value when reduced motion is on.
export function AnimatedNumber({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const rounded = useTransform(mv, (v) => Math.round(v).toLocaleString("en-US"));
  const [text, setText] = useState("0");
  useEffect(() => {
    if (reduce) { setText(value.toLocaleString("en-US")); return; }
    const controls = animate(mv, value, { duration: 0.8, ease: EASE });
    const unsub = rounded.on("change", (v) => setText(v));
    return () => { controls.stop(); unsub(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce]);
  const ref = useRef<HTMLSpanElement>(null);
  return <span ref={ref}>{text}</span>;
}
