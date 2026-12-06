// ClickSpark — adapted from React Bits (DavidHDev/react-bits, MIT +
// Commons Clause, © 2026 David Haz). The ClickSpark component,
// re-implemented for En.DEV. Using it inside this app is permitted;
// do not resell it as a kit.
//
// A particle burst at the click point, drawn on a canvas overlaying the
// wrapped element (pointer-events: none, so links/buttons inside still
// work — the burst is purely decorative and never blocks a click).
// Sparks are the site tokens only: antique amber-gold #D9A441 with a
// few warm off-white #F2EFE9 sparks. No canvas, no animation, no
// handler at all under prefers-reduced-motion.
"use client";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { useClientReducedMotion } from "../useClientReducedMotion";

const DEFAULT_COLORS = ["#D9A441", "#D9A441", "#F2EFE9"];

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
};

export function ClickSpark({
  children,
  count = 12,
  size = 7,
  duration = 500,
  colors = DEFAULT_COLORS,
  className,
}: {
  children: ReactNode;
  /** Sparks per click. */
  count?: number;
  /** Spark line length in px. */
  size?: number;
  /** Burst lifetime in ms. */
  duration?: number;
  /** Spark colours — defaults to the site accent + ink. */
  colors?: string[];
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const rafRef = useRef<number | null>(null);

  // Size the canvas to the wrapper (device-pixel aware) and keep it in
  // sync on resize. Stops the rAF loop when the burst is over.
  useEffect(() => {
    if (reduce) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap);
    return () => {
      ro?.disconnect();
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [reduce]);

  if (reduce) return <div className={className}>{children}</div>;

  const tick = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      rafRef.current = null;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const alive = sparksRef.current.filter((s) => s.life < s.maxLife);
    for (const s of alive) {
      s.life += 1;
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.92;
      s.vy *= 0.92;
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * s.size * 0.45, s.y - s.vy * s.size * 0.45);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    sparksRef.current = alive;
    rafRef.current = alive.length > 0 ? window.requestAnimationFrame(tick) : null;
  };

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    const cx = e.clientX - r.left;
    const cy = e.clientY - r.top;
    const frames = Math.max(1, Math.round(duration / 16.7));
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 3.5;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: frames,
        size,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (rafRef.current === null) rafRef.current = window.requestAnimationFrame(tick);
  };

  return (
    <div ref={wrapRef} onClick={onClick} className={`relative inline-block ${className ?? ""}`}>
      {children}
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
