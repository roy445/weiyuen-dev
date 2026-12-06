"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { LEVEL_LABEL, type Locale } from "@/lib/i18n";
import { useIsMobile } from "./anim/mobile/useIsMobile";
import { useHaptics } from "./anim/mobile/useHaptics";
import styles from "./SkillKeyboard.module.css";

// 3D skill keyboard (redesign v4, reference #1: Naresh-Khatri/3d-portfolio).
//
// Every keycap is one of Wei's 51 real skills, from the database —
// nothing is invented here. Keys are grouped into rows by category,
// like a real keyboard. Hover (mouse) or press (click/tap) a key and
// the readout below shows that skill: full bilingual name, honest
// level label, real description. No percentages anywhere.
//
// 3D is CSS only (perspective + rotateX on the board, layered keycaps
// with a hard bottom edge + shadow). Scroll tilt is READ-ONLY:
// useScroll/useTransform observe scroll position; nothing prevents or
// drives scrolling, no Lenis, no wheel handler. Animation is a single
// sprung motion value on the board — no per-frame React state, no
// 60fps re-render of 51 nodes (the v2 SkillCloud starved wheel events
// that way).
//
// Reduced motion: same SSR-safe pattern as motion.tsx — render
// identically server/client (false), flip after mount. The keyboard
// is then static and flat, fully visible, tap-to-reveal still works.
// Mobile: the CSS module degrades the board to a compact wrapping
// key grid at <=640px; same keys, same readout, no overflow.

export type KeyboardSkill = {
  id: string | number;
  name: string;
  nameEn?: string | null;
  level: string;
  description?: string | null;
  category: string;
  categorySlug?: string | null;
};

// Canonical key for a skill: its English name when one exists,
// otherwise its (Latin) name. Stable across locales — in zh-TW the
// zh name arrives as `name` with `nameEn` alongside; in en the en
// name arrives as `name`.
function canonical(s: KeyboardSkill): string {
  return s.nameEn ?? s.name;
}

// Short cap labels — abbreviations only, always derived from the real
// skill name. Full names live in the readout. Anything not listed
// here (e.g. a skill Wei adds later in admin) falls back to a
// truncation of its real name, never an invented label.
const CAP_LABELS: Record<string, string> = {
  "HTML": "HTML",
  "CSS": "CSS",
  "JavaScript": "JS",
  "TypeScript": "TS",
  "React": "React",
  "Next.js": "Next",
  "Tailwind CSS": "TW",
  "Responsive Design": "RWD",
  "PWA": "PWA",
  "UI/UX Design": "UI/UX",
  "Node.js": "Node",
  "REST API": "REST",
  "Membership Auth & Permissions": "Auth",
  "Backend API Design": "API",
  "File Upload & Processing": "Upload",
  "Scheduling & Background Jobs": "Jobs",
  "PostgreSQL": "PG",
  "Neon": "Neon",
  "SQLite": "SQLite",
  "Drizzle ORM": "Drizzle",
  "Database Schema Design": "Schema",
  "SQL": "SQL",
  "Prisma ORM": "Prisma",
  "Redis": "Redis",
  "OpenAI API": "OpenAI",
  "Gemini API": "Gemini",
  "OpenRouter": "OpenRouter",
  "Prompt Engineering": "Prompt",
  "AI Document Analysis & OCR": "Doc AI",
  "AI Integration": "AI Int.",
  "NVIDIA API": "NVIDIA",
  "Cloudflare Workers AI": "CF AI",
  "Ollama (Local AI)": "Ollama",
  "AI Model Routing": "Routing",
  "AI Auto Failover": "Failover",
  "Git": "Git",
  "GitHub": "GitHub",
  "Vercel": "Vercel",
  "Cloudflare": "CF",
  "GitHub Pages": "Pages",
  "S3-Compatible Object Storage": "S3",
  "VS Code": "VS Code",
  "Environment Variable Management": "Env",
  "Windows / PowerShell": "PS",
  "Web Push": "Push",
  "PDF Processing": "PDF",
  "OCR Text Recognition": "OCR",
  "Canvas": "Canvas",
  "Image & Video Processing Workflows": "Media",
  "File Format Conversion": "Convert",
  "Sharp Image Processing": "Sharp",
};

function capLabel(s: KeyboardSkill): string {
  const mapped = CAP_LABELS[canonical(s)];
  if (mapped) return mapped;
  // Fallback for a future admin-added skill: first word of its real
  // name, truncated — never an invented label.
  const first = canonical(s).split(/[\s(/]+/)[0] ?? "";
  const clean = first.replace(/[^A-Za-z0-9.#+]/g, "");
  return clean.slice(0, 8) || "•";
}

// SSR-safe media-query flag (same pattern as motion.tsx): renders false
// on the server and on first client paint, then flips after mount, so
// there is no hydration mismatch.
function useClientMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    setMatches(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

function useClientReducedMotion() {
  return useClientMediaQuery("(prefers-reduced-motion: reduce)");
}

export default function SkillKeyboard({ skills, locale }: { skills: KeyboardSkill[]; locale: Locale }) {
  const reduce = useClientReducedMotion();
  // Redesign v9, Part 1: mobile tap behaviour. Tap-to-reveal already
  // worked (onClick sets the selection) — what was missing was that
  // the RESULT was invisible: on a phone the readout sits below the
  // board, off-screen, and the tap itself had no tactile answer. So on
  // mobile a tap now fires a light haptic (visual press first, haptic
  // second) and the readout scrolls into view; the readout also flashes
  // amber once per selection so the change is unmissable.
  const isMobile = useIsMobile();
  const { trigger: haptic } = useHaptics();
  const readoutRef = useRef<HTMLDivElement>(null);
  // Narrow viewports (<=640px): the board goes flat. The perspective-
  // projected tilted board measures ~409-457px wide against a 390px
  // viewport (contained by overflow-x: clip, but wider than the screen);
  // the static branch is the documented mobile design and is the same
  // branch reduced-motion users already get.
  const narrow = useClientMediaQuery("(max-width: 640px)");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | number | null>(null);

  // Mobile: bring the readout into view when a new key is tapped.
  // block "nearest" scrolls only if the readout is off-screen, so
  // rapid taps across keys do not yank the page around; reduced motion
  // never scrolls (the readout is already fully visible, just static).
  useEffect(() => {
    if (selectedId === null || !isMobile || reduce) return;
    readoutRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedId, isMobile, reduce]);
  // Click/tap ripple: { id, n } — n re-triggers the ring when the same
  // key is pressed twice in a row. The ring is a pure CSS animation on
  // a span inside the keycap; onAnimationEnd clears it. No timers.
  const rippleN = useRef(0);
  const [ripple, setRipple] = useState<{ id: string | number; n: number } | null>(null);

  // Scroll-driven tilt, read-only: as the keyboard travels through the
  // viewport it eases from a steeper tilt to almost flat. One sprung
  // motion value; no React state updates while scrolling.
  const { scrollYProgress } = useScroll({ target: wrapRef, offset: ["start end", "end start"] });
  const tilt = useTransform(scrollYProgress, [0, 0.6, 1], [26, 14, 8]);
  const tiltSpring = useSpring(tilt, { stiffness: 90, damping: 22, mass: 0.6 });

  if (skills.length === 0) return null;

  // Rows by category, in seed order (getSkills orders by sortOrder).
  const rows: { slug: string; label: string; items: KeyboardSkill[] }[] = [];
  for (const s of skills) {
    const slug = s.categorySlug ?? "other";
    const row = rows.find((r) => r.slug === slug);
    if (row) row.items.push(s);
    else rows.push({ slug, label: s.category, items: [s] });
  }

  const selected = selectedId === null ? null : skills.find((s) => String(s.id) === String(selectedId)) ?? null;

  const board = (
    <>
      <p className={styles.kicker}>
        {locale === "en"
          ? `Every key is a real skill — press one to see it (${skills.length} keys)`
          : `每一顆按鍵都是一項真實技能，點一下看看（共 ${skills.length} 顆按鍵）`}
      </p>
      <div className={styles.board}>
        {rows.map((row) => (
          <div key={row.slug} className={styles.row}>
            <span className={styles.rowLabel}>{row.label}</span>
            <div className={styles.keys}>
              {row.items.map((s) => {
                const label = capLabel(s);
                const isSelected = selected !== null && String(selected.id) === String(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`${styles.key} ${label.length > 6 ? styles.keyLong : ""} ${isSelected ? styles.keySelected : ""}`}
                    aria-pressed={isSelected}
                    aria-label={canonical(s)}
                    onMouseEnter={() => setSelectedId(s.id)}
                    onFocus={() => setSelectedId(s.id)}
                    onClick={() => { setSelectedId(s.id); if (isMobile) haptic("light"); rippleN.current += 1; setRipple({ id: s.id, n: rippleN.current }); }}
                  >
                    {label}
                    {ripple !== null && String(ripple.id) === String(s.id) ? (
                      <span key={ripple.n} aria-hidden className={styles.ripple} onAnimationEnd={() => setRipple(null)} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  // The readout stays flat and legible — only the keycap board tilts.
  // The content wrapper is keyed by the selected skill (or "hint") so a
  // new selection fades in gently (opacity-only, 0.3s). The panel itself
  // is flexible-height by design — min-height only, no max-height, no
  // clipping — so the multi-sentence explanations another worker is
  // writing for all 51 skills simply make the panel taller; nothing
  // overlaps the board on desktop or mobile.
  const readout = (
    <div ref={readoutRef} className={styles.readout} aria-live="polite">
      {selected === null ? (
        <div key="hint" className={styles.readoutBody}>
          <p className={styles.readoutHint}>
            {locale === "en"
              ? "Hover over a key — or tap one — to see what it is, how I use it, and what it does."
              : "把滑鼠移到按鍵上，或點一下按鍵，就可以看到這項技能是什麼、我怎麼使用它。"}
          </p>
        </div>
      ) : (
        <div key={String(selected.id)} className={`${styles.readoutBody} ${isMobile ? styles.readoutFlash : ""}`}>
          <p className={styles.readoutName}>{selected.name}</p>
          {locale === "zh-TW" && selected.nameEn && selected.nameEn !== selected.name ? (
            <p className={styles.readoutEnName}>{selected.nameEn}</p>
          ) : null}
          <div className={styles.readoutMeta}>
            <span className={styles.levelChip}>{LEVEL_LABEL[locale][selected.level] ?? selected.level}</span>
            <span className={styles.catChip}>{selected.category}</span>
          </div>
          {selected.description ? <p className={styles.readoutDesc}>{selected.description}</p> : null}
        </div>
      )}
    </div>
  );

  // Reduced motion or narrow viewport: static, flat, fully visible — no scroll tilt.
  if (reduce || narrow) {
    return (
      <div ref={wrapRef} className={styles.wrap}>
        {board}
        {readout}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <motion.div style={{ rotateX: tiltSpring, transformPerspective: 1300 }}>
        {board}
      </motion.div>
      {readout}
    </div>
  );
}
