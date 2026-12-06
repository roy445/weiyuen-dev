"use client";
import { Children, cloneElement, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useTransform, useScroll, useSpring, animate } from "framer-motion";
import { usePathname } from "next/navigation";
import styles from "./motion.module.css";
import { useIsMobile } from "./anim/mobile/useIsMobile";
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
  const isMobile = useIsMobile();
  const { ref, inView } = useInViewOnce<HTMLDivElement>();
  if (reduce) return <div className={className}>{children}</div>;
  // Redesign v9, Part 1: on mobile the entrance is stronger (36px +
  // blur, see .mRevealIn in motion.module.css) so it reads at 390px,
  // where the desktop 28px fade arrives almost unnoticed. Same
  // guarantee — the base state is fully visible, the entrance only
  // plays once in view. Desktop keeps the v8 path exactly.
  if (isMobile) {
    return (
      <div ref={ref} className={`${className ?? ""} ${styles.mReveal} ${inView ? styles.mRevealIn : ""}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
        {children}
      </div>
    );
  }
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
// `accent` renders a trailing substring (e.g. ".DEV" in "En.DEV") in
// the accent colour — it scrambles along with the rest, then resolves.
// `accentGradient` (redesign v6, second-batch reference #4 Magic UI:
// animated gradient text, kept only on this one hero word) renders that
// trailing substring in a slow amber → light-amber → off-white gradient
// instead of flat amber; under reduced motion the gradient is static.
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$";
export function DecodeText({ text, className, as: Tag = "span", accent, accentGradient }: { text: string; className?: string; as?: "span" | "h1" | "h2" | "h3" | "p"; accent?: string; accentGradient?: boolean }) {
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
  const accentAt = accent ? text.indexOf(accent) : -1;
  if (accentAt >= 0) {
    return (
      <Tag ref={ref as never} className={className}>
        {shown.slice(0, accentAt)}
        <span className={accentGradient ? styles.gradientText : "text-accent"}>{shown.slice(accentAt)}</span>
      </Tag>
    );
  }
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

// --- Redesign v4 primitives (2026-12-06, references #2 / #3 / #6, checked
// against #7 restraint). Magnetic already existed above and already meets
// the v4 spec (mouse-only, small radius, reduced-motion gate), so it is
// kept unchanged. Same v2 rules apply to everything below: content is
// visible by default, no scroll hijacking, reduced motion renders plainly.

// StaggerHeadline: word-by-word headline reveal (reference #6). The full
// text is in the DOM from the first paint (SSR shows the final heading);
// once in view each word rises in 70ms apart. Under reduced motion it is
// just the plain heading. CJK text has no spaces, so it reveals as one
// word — correct behaviour, not a bug.
export function StaggerHeadline({ text, className, as: Tag = "h2", delay = 0 }: { text: string; className?: string; as?: "span" | "h1" | "h2" | "h3" | "p"; delay?: number }) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLHeadingElement>(0.3);
  if (reduce) return <Tag className={className}>{text}</Tag>;
  const words = text.split(" ");
  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className={`${styles.word} ${inView ? styles.wordIn : ""}`} style={{ "--wd": `${delay + i * 70}ms` } as React.CSSProperties}>
          {w}{i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </Tag>
  );
}

// TiltCard: subtle 3D tilt on pointer move (reference #2), springing back
// on leave. framer-motion motion values + springs drive the transform, so
// pointer moves never trigger a React re-render. Mouse only — touch
// pointers and reduced motion get a plain static card.
export function TiltCard({ children, className, max = 5 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useClientReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 20 });
  const sry = useSpring(ry, { stiffness: 200, damping: 20 });
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={`${styles.tilt} ${className ?? ""}`}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 900 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry.set(px * max * 2);
        rx.set(-py * max * 2);
      }}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}
    >
      {children}
    </motion.div>
  );
}

// CircularBadge: rotating circular text ring (reference #6). The ring
// text is the site's real slogan from src/lib/i18n.ts ("Building Ideas
// Into Real Products") under the new brand name En.DEV (renamed
// 2026-12-06) — no availability claim, no invented copy. The ring is
// decorative (aria-hidden); the centre mark is the nav's "E.".
export function CircularBadge({ className }: { className?: string }) {
  const reduce = useClientReducedMotion();
  const id = useId();
  const ringText = "En.DEV • BUILDING IDEAS INTO REAL PRODUCTS • ";
  return (
    <div className={`${styles.badge} text-muted ${className ?? ""}`} aria-hidden>
      <svg viewBox="0 0 120 120" className={`${styles.badgeSvg} ${reduce ? "" : styles.badgeSpin}`}>
        <defs>
          <path id={id} d="M 60,60 m -44,0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" fill="none" />
        </defs>
        <text className={styles.badgeText}>
          <textPath href={`#${id}`}>{ringText}</textPath>
        </text>
      </svg>
      <span className={styles.badgeCenter}>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent font-display text-base font-bold text-onAccent">E.</span>
      </span>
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

// --- Redesign v5 primitives (2026-12-06). Same v2 rules: content is
// visible by default, no scroll hijacking, reduced motion renders
// plainly. The hero-spotlight item from the v5 brief is NOT a separate
// primitive here — the follow-up made it page-wide, so it lives in
// AmbientBackground.tsx (one fixed layer, mounted in the locale layout
// next to the starfield) instead of a second glow competing in the hero.

// StatCounter: an honest number (counted from the real database on the
// server) that counts up 0 → value once, when it scrolls into view.
// SSR and the pre-JS paint show the FINAL value (never a "0" for a
// no-JS visitor); reduced motion shows the final value immediately.
// Unlike AnimatedNumber above (dashboard-only, starts at "0"), this one
// is safe for public pages.
export function StatCounter({ value }: { value: number }) {
  const reduce = useClientReducedMotion();
  const { ref, inView } = useInViewOnce<HTMLSpanElement>(0.5);
  const [text, setText] = useState(value.toLocaleString("en-US"));
  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, value, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (v) => setText(Math.round(v).toLocaleString("en-US")),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);
  return <span ref={ref}>{text}</span>;
}

// SkillMarquee: a slow strip of Wei's real skill names (from the same
// data as the keyboard — never invented, never hardcoded). The list is
// rendered twice and translated -50% for a seamless loop; ~90s per
// loop is deliberately slow. Pauses on hover / focus-within. Hidden
// entirely under prefers-reduced-motion (CSS kill-switch — no flash,
// no JS needed). The visible track is aria-hidden; a screen-reader-only
// copy lists each name once (the skills are already listed in the
// Skills section and the keyboard, so the marquee adds no new info).
export function SkillMarquee({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  const doubled = [...names, ...names];
  return (
    <div className={styles.marquee}>
      <div className={styles.marqueeTrack} aria-hidden="true">
        {doubled.map((n, i) => (
          <span key={i} className={styles.marqueeItem}>
            {n}
            <span aria-hidden="true" className={styles.marqueeDot}>•</span>
          </span>
        ))}
      </div>
      <span className="sr-only">{names.join(", ")}</span>
    </div>
  );
}

// --- Redesign v6, second-batch reference #4 (magicuidesign/portfolio,
// Magic UI) — no new dependencies (framer-motion already installed;
// these two are pure CSS + the existing primitives). Same v2 rules:
// content is visible by default, no scroll hijacking, reduced motion
// renders plainly (the sweep and the gradient both freeze to a static
// state; see motion.module.css).

// ShimmerButton: a primary CTA with a slow light band sweeping across
// it (Magic UI "shimmer button", restrained edition — one sweep every
// ~3.2s, monochrome: a white sheen on the off-white button, no extra
// colour, no pulsing border). It is just an <a> with .btn-primary +
// .shimmerBtn, so without CSS/JS it is still a plain working link with
// a 44px tap target.
export function ShimmerButton({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} className={`btn-primary ${styles.shimmerBtn} ${className ?? ""}`}>
      {children}
    </a>
  );
}
