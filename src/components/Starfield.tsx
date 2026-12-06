"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./Starfield.module.css";

// Atmosphere (redesign v4, 2026-12-06) — refs #4 (subtle starfield) +
// #5 (firefly accents), calibrated by #7 (restraint: felt, not noticed).
//
// Plain Canvas 2D, no dependencies, no three.js. One fixed canvas sits
// BEHIND all content (z-index -1, pointer-events none, aria-hidden) and
// paints sparse, slow-drifting warm-white specks plus a handful of
// warm-orange fireflies over the deeper near-black base (#0A0A0C).
//
// Performance guards:
//  - rAF capped at ~30fps (33ms frame budget). A slow ambient field does
//    not need 60fps, and the v2 scroll-bug lesson was that heavy per-frame
//    work starves wheel events; 30fps canvas pixels are cheap and smooth
//    enough for specks drifting a fraction of a pixel per frame.
//  - Pauses when the tab is hidden (visibilitychange) and when the canvas
//    leaves the viewport (IntersectionObserver — always intersecting for a
//    fixed canvas, kept as a guard if positioning ever changes).
//  - devicePixelRatio capped at 2.
//  - Fully OFF under prefers-reduced-motion: no canvas is rendered at
//    all. SSR-safe: the gate flips only after mount, so server and first
//    client paint agree on "nothing" (same pattern as
//    useClientReducedMotion in motion.tsx).
//
// Neural-network canvas (#8): evaluated and SKIPPED. The hero is owned
// by Worker A (3D skill keyboard); a network canvas behind/around it
// would be a second competing 3D element. The starfield is the single
// ambient accent. If a network accent is ever wanted, it belongs in a
// different section, not the hero.
//
// No Lenis, no scroll hijacking, no preventDefault — native scrolling
// only. The canvas never receives pointer events and cannot cause
// horizontal overflow (position: fixed, inset: 0, no vw widths).

const FRAME_MS = 1000 / 30; // ~30fps cap
const MAX_DPR = 2;
const FIREFLY_COUNT = 6; // sparse accent, not a swarm

type Star = {
  x: number; y: number; r: number; alpha: number;
  vx: number; vy: number; phase: number; speed: number; orange: boolean;
};
type Firefly = {
  baseX: number; baseY: number; r: number;
  phase: number; speed: number; amp: number;
};

function makeStars(w: number, h: number): Star[] {
  const count = Math.round(Math.min(90, Math.max(40, (w * h) / 22000)));
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.4 + Math.random() * 1.0,
      alpha: 0.15 + Math.random() * 0.4,
      vx: (Math.random() - 0.5) * 0.06,
      vy: (Math.random() - 0.5) * 0.06,
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.9,
      // ~1 in 5 specks is muted amber-gold (#D9A441); the rest warm white.
      orange: Math.random() < 0.2,
    });
  }
  return stars;
}

function makeFireflies(w: number, h: number): Firefly[] {
  const flies: Firefly[] = [];
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    flies.push({
      baseX: w * (0.15 + Math.random() * 0.7),
      baseY: h * (0.15 + Math.random() * 0.7),
      r: 1.2 + Math.random() * 1.0,
      phase: Math.random() * Math.PI * 2,
      speed: 0.25 + Math.random() * 0.25,
      amp: 18 + Math.random() * 16,
    });
  }
  return flies;
}

export default function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  // Reduced-motion gate (SSR-safe: server + first client paint render
  // nothing; the effect flips it on only for motion-ok users).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setEnabled(!mq.matches);
    const onChange = (e: MediaQueryListEvent) => setEnabled(!e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = 0;
    let paused = false; // tab hidden
    let visible = true; // IntersectionObserver state
    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let flies: Firefly[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = makeStars(w, h);
      flies = makeFireflies(w, h);
    };
    resize();
    window.addEventListener("resize", resize);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { threshold: 0 });
    io.observe(canvas);

    const onVisibility = () => { paused = document.hidden; };
    document.addEventListener("visibilitychange", onVisibility);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (paused || !visible) return;
      if (now - last < FRAME_MS) return; // ~30fps cap
      last = now;
      ctx.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const s of stars) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < -2) s.x = w + 2;
        else if (s.x > w + 2) s.x = -2;
        if (s.y < -2) s.y = h + 2;
        else if (s.y > h + 2) s.y = -2;
        const a = s.alpha * (0.7 + 0.3 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = s.orange
          ? `rgba(217, 164, 65, ${a.toFixed(3)})`
          : `rgba(242, 239, 233, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const f of flies) {
        const dx = Math.sin(t * f.speed + f.phase) * f.amp;
        const dy = Math.cos(t * f.speed * 0.8 + f.phase * 1.3) * f.amp * 0.6;
        const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(t * f.speed * 1.7 + f.phase));
        // Soft glow without shadowBlur (slow): a faint wide halo + a
        // small bright core, both muted amber-gold.
        ctx.fillStyle = `rgba(217, 164, 65, ${(a * 0.25).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.baseX + dx, f.baseY + dy, f.r * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(227, 180, 90, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.baseX + dx, f.baseY + dy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      io.disconnect();
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} aria-hidden="true" className={styles.canvas} />;
}
