"use client";

// 阿狐 (A-Hu) bottom-right pet widget — fixed on every public page.
//
// 阿狐 is STATIC by default (2026-12-01, Wei: 「不要讓他一直動，點擊才會笑」) —
// no idle floating, blinking, waving, or wiggling; it only celebrates
// (pop + sparkles) when clicked/tapped, and the speech bubble rotates
// through lines that introduce Wei and recommend REAL site sections and
// REAL visible projects only. Drafts (e.g. FLUXKIT) are never passed in by
// the layout, so they are never recommended. Nothing here invents claims,
// stats, or links: every href is a real route, every project line comes
// from the visible-projects list the layout passes in.
//
// - Clicking 阿狐: happy jump + next line (celebrating variant briefly).// - Minimize button: collapses to a small peeking 阿狐 button; the choice
//   is remembered in localStorage. Clicking the peeking button reopens it.
// - Mobile: the pet is smaller, sits fixed at the bottom-right with
//   safe-area insets, the bubble fits a 360px phone, and it auto-collapses
//   to the peeking button whenever the footer is on screen, so it never
//   covers footer links, the copyright line, or (with the footer's extra
//   bottom padding) any page content at the very bottom. Tapping the
//   peeking button while the footer is visible reopens it until the
//   footer scrolls away again.
//   The mobile bottom offset is 4.5rem (not 0.75rem): in-app browsers such
//   as Samsung Internet overlay a bottom toolbar (~56px) that
//   env(safe-area-inset-bottom) does not account for on Android, and with
//   the old offset the pet was half cut off at the bottom edge (seen in
//   Wei's 2026-11-30 screenshots). 4.5rem clears the toolbar; desktop
//   keeps sm:bottom-5.
// - All motion is CSS (globals.css) and the global prefers-reduced-motion
//   rule disables it; the line rotation itself is a content change, not
//   motion, and pauses while minimized.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { X, ChevronRight } from "lucide-react";
import Mascot, { type MascotVariant } from "@/components/Mascot";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import type { Locale } from "@/lib/i18n";
import type { ThemeId } from "@/lib/theme";

type PetLine = { zh: string; en: string; href?: string; variant: MascotVariant };
type PetProject = { slug: string; title: string };

const STORAGE_KEY = "aju-pet-minimized";
const ROTATE_MS = 7000;

function buildLines(locale: Locale, projects: PetProject[]): PetLine[] {
  const lines: PetLine[] = [
    { zh: "嗨，我是阿狐！Wei 是一名學生獨立開發者，喜歡把想法做成真正的產品。", en: "Hi, I'm A-Hu! Wei is a student independent developer who loves turning ideas into real products.", variant: "wave" },
    { zh: "「Building Ideas Into Real Products.」是 Wei 的信念！", en: "\u201CBuilding Ideas Into Real Products.\u201D — that's Wei's motto!", variant: "happy" },
    { zh: "Wei 是全端網站開發・人工智慧整合的開發者，正在持續做作品！", en: "Wei is a Full-Stack & AI Developer, always building something new!", variant: "coding" },
    { zh: "想看看 Wei 做了什麼？去作品集逛逛吧！", en: "Want to see what Wei has built? Come browse the Projects page!", href: `/${locale}/projects`, variant: "pointing" },
  ];
  // Real visible projects only — the layout passes published projects;
  // drafts are never in this list, so they are never recommended.
  for (const p of projects.slice(0, 3)) {
    lines.push({
      zh: `推薦作品「${p.title}」，點我去看看！`,
      en: `Featured project: \u201C${p.title}\u201D — tap me to take a look!`,
      href: `/${locale}/projects/${p.slug}`,
      variant: "celebrating",
    });
  }
  lines.push(
    { zh: "好奇 Wei 會哪些技術？技術能力頁有完整清單！", en: "Curious what tech Wei uses? The Skills page has the full list!", href: `/${locale}/skills`, variant: "pointing" },
    { zh: "想更認識 Wei？關於我頁面有他的介紹！", en: "Want to know Wei better? The About page has his story!", href: `/${locale}/about`, variant: "thinking" },
    { zh: "有合作想法嗎？寫信給 Wei 吧，他會回覆你！", en: "Got a collaboration idea? Send Wei a message — he'll reply!", href: `/${locale}/contact`, variant: "happy" },
    { zh: "讓我想想今天要推薦什麼…", en: "Let me think about what to recommend today…", variant: "thinking" },
    { zh: "我在這裡喔！點我聊聊！", en: "I'm right here! Tap me to chat!", variant: "peeking" },
  );
  return lines;
}

export default function PetWidget({ locale, projects, season = "cute" }: { locale: Locale; projects: PetProject[]; season?: ThemeId }) {
  const lines = useMemo(() => buildLines(locale, projects), [locale, projects]);
  const [ready, setReady] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [index, setIndex] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const celebrateTimer = useRef<number | null>(null);

  // Auto-collapse near the footer (see header comment): on a phone the pet
  // must never sit on top of the footer links or copyright. `footerInView`
  // is true while any part of <footer> is on screen; `peekOverride` lets
  // a visitor reopen the pet anyway until the footer scrolls away again.
  const [footerInView, setFooterInView] = useState(false);
  const [peekOverride, setPeekOverride] = useState(false);
  const collapsed = minimized || (footerInView && !peekOverride);

  // localStorage is client-only: read it after mount so server and client
  // render the same HTML (no hydration mismatch).
  useEffect(() => {
    try { setMinimized(window.localStorage.getItem(STORAGE_KEY) === "1"); } catch { /* private mode */ }
    setReady(true);
  }, []);

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const io = new IntersectionObserver(
      (entries) => setFooterInView(entries[0]?.isIntersecting ?? false),
      { threshold: 0 },
    );
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  // Once the footer is gone, a manual reopen near it is forgotten.
  useEffect(() => { if (!footerInView) setPeekOverride(false); }, [footerInView]);

  useEffect(() => {
    if (!ready || collapsed) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % lines.length), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [ready, collapsed, lines.length]);

  useEffect(() => () => { if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current); }, []);

  const poke = () => {
    setCelebrating(true);
    setBubbleOpen(true);
    if (celebrateTimer.current) window.clearTimeout(celebrateTimer.current);
    celebrateTimer.current = window.setTimeout(() => setCelebrating(false), 900);
    setIndex((i) => (i + 1) % lines.length);
  };

  const toggleMinimized = (next: boolean) => {
    setMinimized(next);
    try { window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0"); } catch { /* private mode */ }
  };

  if (!ready) return null;
  const zh = locale === "zh-TW";
  const name = zh ? MASCOT_NAME : MASCOT_NAME_EN;

  // Collapsed = visitor minimized it, or the footer is on screen (the pet
  // shrinks to a pill button so the footer stays fully tappable).
  // Tapping the pill reopens it: permanently when the visitor had
  // minimized it, or just until the footer scrolls away when it was the
  // auto-collapse.
  if (collapsed) {
    return (
      <div className="fixed bottom-[max(4.5rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-50 sm:bottom-5 sm:right-5" role="complementary" aria-label={name}>
        <button
          type="button"
          onClick={() => { if (minimized) toggleMinimized(false); else setPeekOverride(true); }}
          aria-label={zh ? "打開阿狐" : "Open A-Hu"}
          title={name}
          className="flex items-center gap-1 rounded-full border-2 border-line bg-card py-1 pl-1 pr-2.5 shadow-[0_16px_32px_-12px_rgb(230_145_30/0.55)] transition hover:border-accent"
        >
          <span className="block h-9 w-9 shrink-0"><Mascot variant="wave" season={season} size={36} locale={locale} interactive={false} className="h-9 w-9" /></span>
          <ChevronRight size={16} className="rotate-180 text-accent" />
        </button>
      </div>
    );
  }

  const line = lines[index % lines.length];
  const variant: MascotVariant = celebrating ? "celebrating" : line.variant;
  const bubble = (
    <div key={index} className="pet-bubble-in relative mb-1 w-[min(264px,calc(100vw-5rem))] rounded-2xl border-2 border-line bg-card p-3 pr-10 shadow-[0_20px_38px_-18px_rgb(180_110_20/0.45)] sm:p-3.5 sm:pr-10">
      <button
        type="button"
        onClick={() => setBubbleOpen(false)}
        aria-label={zh ? "關閉對話框" : "Close bubble"}
        className="absolute right-1 top-1 flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 text-muted transition hover:bg-surface hover:text-ink"
      >
        <X size={14} />
      </button>
      <p className="text-xs font-bold text-accent">{name}</p>
      <p className="mt-1 break-words text-sm leading-relaxed">{zh ? line.zh : line.en}</p>
      {line.href ? (
        <Link href={line.href} className="mt-2.5 inline-flex min-h-11 items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90">
          {zh ? "點我去看看 →" : "Tap to visit →"}
        </Link>
      ) : null}
      <span aria-hidden="true" className="absolute -bottom-[9px] right-10 h-4 w-4 rotate-45 border-b-2 border-r-2 border-line bg-card" />
    </div>
  );

  return (
    <div className="fixed bottom-[max(4.5rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-50 flex max-w-[calc(100vw-1.5rem)] flex-col items-end gap-1 sm:bottom-5 sm:right-5" role="complementary" aria-label={name}>
      {bubbleOpen ? bubble : null}
      <div className="flex items-end gap-1.5">
        {!bubbleOpen && (
          <span className="mb-2 hidden rounded-full bg-card px-2.5 py-1 text-xs text-muted shadow-[0_10px_20px_-10px_rgb(180_110_20/0.5)] sm:block">
            {zh ? "點阿狐聊聊" : "Tap A-Hu to chat"}
          </span>
        )}
        <button
          type="button"
          onClick={() => toggleMinimized(true)}
          aria-label={zh ? "收起阿狐" : "Minimize A-Hu"}
          title={zh ? "收起阿狐" : "Minimize A-Hu"}
          className="mb-1 flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line bg-card p-2.5 text-muted shadow-soft transition hover:text-ink"
        >
          <X size={14} />
        </button>
        <button
          type="button"
          onClick={poke}
          aria-label={zh ? `${name}：點我換一句話` : `${name}: tap me for another line`}
          className="block transition hover:-translate-y-0.5"
        >
          <span className="pet-mascot block w-16 sm:w-[84px]"><Mascot variant={variant} season={season} size={84} locale={locale} interactive={false} className="h-auto w-full" /></span>
        </button>
      </div>
    </div>
  );
}
