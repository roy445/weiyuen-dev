// KeyboardCascade — v8 item (7), anime.js grid stagger.
// Skill-keyboard entrance cascade: the keycaps ripple in from the
// center of the board (anime.js v5 stagger with `from: "center"`,
// verified from the installed node_modules/animejs types:
// StaggerParams.from: number | "first" | "center" | "last" | "random").
// Built on the INSTALLED animejs v5 API: animate(targets, params) with
// `delay: stagger(ms, { from })`.
//
// Mount: wrap ONLY the <SkillKeyboard> (its only <button> descendants
// are the keycaps — the selector is scoped to this wrapper). The keys
// are fully visible by default; the animation is created lazily the
// first time the board enters the viewport, so there is no flash of
// hidden keys and no-JS visitors see the whole keyboard. Under
// prefers-reduced-motion it is a plain wrapper. The keyboard's own
// press ripple / readout behaviour is untouched.
"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { animate, stagger } from "animejs";
import { useClientReducedMotion } from "../useClientReducedMotion";

export function KeyboardCascade({
  children,
  className,
  staggerMs = 18,
  from = "center",
}: {
  children: ReactNode;
  className?: string;
  /** Per-key delay in ms. */
  staggerMs?: number;
  /** Stagger origin: "center" ripples out from the middle key. */
  from?: "center" | "first" | "last";
}) {
  const reduce = useClientReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduce) return;
    const wrap = wrapRef.current;
    if (!wrap || typeof IntersectionObserver === "undefined") return;
    let anim: ReturnType<typeof animate> | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const keys = Array.from(wrap.querySelectorAll("button"));
        if (keys.length === 0) return;
        anim = animate(keys, {
          opacity: [0, 1],
          translateY: [16, 0],
          scale: [0.94, 1],
          duration: 450,
          delay: stagger(staggerMs, { from }),
          ease: "outExpo",
        });
      },
      { threshold: 0.2, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(wrap);
    return () => {
      io.disconnect();
      if (anim) anim.revert();
    };
  }, [reduce, staggerMs, from]);

  return (
    <div ref={wrapRef} className={className}>
      {children}
    </div>
  );
}
