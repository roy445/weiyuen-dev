"use client";
import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useTransform, useScroll, useSpring, animate } from "framer-motion";
import { usePathname } from "next/navigation";
import { Code2, Layout, Server, Database, BrainCircuit, Palette, Rocket, Wrench, Globe, Smartphone, Terminal, GitBranch, Image as ImageIcon } from "lucide-react";

// Redesign v2 motion primitives (2026-12-06).
//
// Lesson from the preview scroll bug: NEVER pre-hide content and NEVER
// hijack scrolling. So:
//  - Reveal renders fully visible by default; `.in` only PLAYS an entrance
//    once the element enters the viewport. If IntersectionObserver never
//    fires (or JS fails), the content is still there.
//  - Parallax / scroll progress only READ scroll position (framer-motion
//    useScroll) — no preventDefault, no Lenis, native scrolling stays.
//  - Everything renders plainly under prefers-reduced-motion.

const EASE = [0.22, 1, 0.36, 1] as const;

// Reduced-motion flag that is SAFE for SSR: framer-motion's
// useReducedMotion() returns null on the server and the real value on the
// client, so branching on it during render causes React hydration errors
// (#418/#423) for reduced-motion users (found by the 2026-12-06
// real-browser verification). This hook renders identically on server and
// client (false), then flips after mount if the user prefers reduced
// motion. The CSS kill-switch in globals.css already handles CSS
// animations immediately; this only gates the JS-driven ones.
function useClientReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

function useInViewOnce<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setInView(true); io.disconnect(); }
    }, { threshold, rootMargin: "0px 0px -60px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLDivElement>();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div ref={ref} className={`${className ?? ""} ${inView ? "reveal in" : "reveal"}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}

// Stagger: children enter one after another (90ms apart) once in view.
// StaggerItem is just a Reveal with an auto-assigned delay.
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useClientReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div className={className}>
      {Children.map(children, (child, i) =>
        isValidElement(child) ? cloneElement(child as React.ReactElement<{ delay?: number }>, { delay: i * 90 }) : child
      )}
    </div>
  );
}

export function StaggerItem({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return <Reveal delay={delay} className={className}>{children}</Reveal>;
}

// Soft mount animation on navigation (keyed by pathname). CSS-only:
// `.page-in` animates opacity/translate on mount and never hides content.
export function PageFade({ children }: { children: ReactNode }) {
  const reduce = useClientReducedMotion();
  const pathname = usePathname();
  if (reduce) return <>{children}</>;
  return <div key={pathname} className="page-in">{children}</div>;
}

// Gentle press feedback for buttons / tappable cards: squishes slightly on
// tap, springs back. Renders as a plain wrapper under reduced motion.
export function Squish({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useClientReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
      {children}
    </motion.div>
  );
}

// Animated count-up for dashboard stats. Static value when reduced motion is on.
export function AnimatedNumber({ value }: { value: number }) {
  const reduce = useClientReducedMotion();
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
  return <span>{text}</span>;
}

// Decode / scramble heading: random glyphs resolve into the real text,
// left to right, once in view. SSR and the pre-JS paint show the FINAL
// text (never an empty heading); reduced motion shows the final text.
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$";
export function DecodeText({ text, className, as: Tag = "span" }: { text: string; className?: string; as?: "span" | "h1" | "h2" | "h3" | "p" }) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.4);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (!inView || reduce) { setShown(text); return; }
    let frame = 0;
    const total = 14;
    const id = window.setInterval(() => {
      frame += 1;
      const done = Math.floor((frame / total) * text.length);
      let out = text.slice(0, done);
      for (let i = done; i < text.length; i++) {
        out += text[i] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setShown(out);
      if (frame >= total) { window.clearInterval(id); setShown(text); }
    }, 42);
    return () => window.clearInterval(id);
  }, [inView, text, reduce]);
  return <Tag ref={ref as never} className={className}>{shown}</Tag>;
}

// Magnetic hover: the element drifts a little toward the cursor (pointer
// devices only). Pure transform — never touches scrolling.
export function Magnetic({ children, strength = 0.3, className }: { children: ReactNode; strength?: number; className?: string }) {
  const reduce = useClientReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ x: 0, y: 0 });
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div
      ref={ref}
      className={`magnetic ${className ?? ""}`}
      style={{ transform: `translate(${t.x}px, ${t.y}px)` }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        setT({ x: (e.clientX - (r.left + r.width / 2)) * strength, y: (e.clientY - (r.top + r.height / 2)) * strength });
      }}
      onPointerLeave={() => setT({ x: 0, y: 0 })}
    >
      {children}
    </div>
  );
}

// Spotlight card: a warm glow follows the cursor across the card
// (CSS var --mx/--my, see .spot-card in globals.css).
export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`spot-card ${className ?? ""}`}
      onPointerMove={(e) => {
        const el = e.currentTarget;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

// Thin progress bar pinned to the top of the viewport. READ-ONLY:
// useScroll observes scroll position; it never prevents or drives it.
export function ScrollProgress() {
  const reduce = useClientReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  if (reduce) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] origin-left bg-accent"
      style={{ scaleX }}
    />
  );
}

// Hero parallax: the wrapped element drifts up slowly as the page
// scrolls (read-only transform from useScroll). Disabled under
// reduced motion.
export function HeroParallax({ children, className, amount = 60 }: { children: ReactNode; className?: string; amount?: number }) {
  const reduce = useClientReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 600], [0, -amount]);
  if (reduce) return <div className={className}>{children}</div>;
  return <motion.div className={className} style={{ y }}>{children}</motion.div>;
}

// 3D skill icon cloud: skill chips distributed on a fibonacci sphere,
// rotating slowly, pausing on hover / via the pause button, tilting with
// the mouse. Reduced motion (or no JS): a static chip grid — every skill
// is still visible.
const CLOUD_ICONS: Record<string, ReactNode> = {
  Code2: <Code2 size={16} />, Layout: <Layout size={16} />, Server: <Server size={16} />,
  Database: <Database size={16} />, BrainCircuit: <BrainCircuit size={16} />, Palette: <Palette size={16} />,
  Rocket: <Rocket size={16} />, Wrench: <Wrench size={16} />, Globe: <Globe size={16} />,
  Smartphone: <Smartphone size={16} />, Terminal: <Terminal size={16} />, GitBranch: <GitBranch size={16} />,
  Image: <ImageIcon size={16} />,
};

export type CloudItem = { name: string; icon?: string | null };

export function SkillCloud({ items, pauseLabel, resumeLabel }: { items: CloudItem[]; pauseLabel: string; resumeLabel: string }) {
  const reduce = useClientReducedMotion();
  const [paused, setPaused] = useState(false);
  const [angle, setAngle] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const points = items.map((_, i) => {
    const n = items.length;
    const y = 1 - (i / Math.max(n - 1, 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = 2.399963 * i;
    return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
  });

  // Ambient rotation: 20fps is smooth enough for a slow cloud and keeps
  // the main thread free for real scrolling (a 60fps React re-render of
  // 51 nodes starved wheel events on a slow VM in verification).
  useEffect(() => {
    if (reduce || paused) return;
    const id = window.setInterval(() => setAngle((a) => a + 0.011), 50);
    return () => window.clearInterval(id);
  }, [reduce, paused]);

  if (reduce) {
    return (
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-sm">
            <span className="text-accent">{CLOUD_ICONS[s.icon ?? ""] ?? <Code2 size={16} />}</span>{s.name}
          </span>
        ))}
      </div>
    );
  }

  const radius = 150;
  return (
    <div>
      <div
        ref={containerRef}
        className="relative mx-auto h-[340px] w-full max-w-[340px] overflow-hidden"
        role="img"
        aria-label={items.map((s) => s.name).join(", ")}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const el = containerRef.current;
          if (!el) return;
          const r = el.getBoundingClientRect();
          setTilt({ x: (e.clientY - (r.top + r.height / 2)) / r.height, y: (e.clientX - (r.left + r.width / 2)) / r.width });
        }}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        {items.map((s, i) => {
          const p = points[i];
          const cos = Math.cos(angle), sin = Math.sin(angle);
          const x = p.x * cos - p.z * sin;
          const z = p.x * sin + p.z * cos;
          const y = p.y;
          const tx = x * radius + tilt.y * 22;
          const ty = y * radius + tilt.x * 22;
          const scale = 0.55 + ((z + 1) / 2) * 0.75;
          const opacity = 0.35 + ((z + 1) / 2) * 0.65;
          return (
            <span
              key={s.name}
              className="cloud-node flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-card/90 px-2.5 py-1.5 text-xs font-medium shadow-soft backdrop-blur-sm"
              style={{ transform: `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(${scale})`, opacity, zIndex: Math.round((z + 1) * 10) }}
            >
              <span className="text-accent">{CLOUD_ICONS[s.icon ?? ""] ?? <Code2 size={16} />}</span>
              {s.name}
            </span>
          );
        })}
        <span className="sr-only">{items.map((s) => s.name).join(", ")}</span>
      </div>
      <div className="mt-2 text-center">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="rounded-full border border-line bg-card px-4 py-2 text-xs font-medium text-muted transition hover:border-accent hover:text-accent"
          aria-pressed={paused}
        >
          {paused ? resumeLabel : pauseLabel}
        </button>
      </div>
    </div>
  );
}
