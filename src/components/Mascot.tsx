"use client";

// 阿狐 (A-Hu) — the WEIYUEN.DEV brand mascot (replaces 阿橘, 2026-12-01).
//
// PNG illustrations, the SAME 16 files as the DEMO preview:
//   public/mascot/aju-{hero|coding|sleep|cheer}[-christmas|-halloween|-premium].png
// rendered with a plain <img> (no next/image — the DEMO does the same, and
// the files are static public assets). The image-free CSS 3D version
// (.aju-* rules in globals.css) was replaced by these PNGs on 2026-12-01
// because it looked very different from the DEMO's polished illustrations;
// the PNGs must ship together with this component (the srcs below 404
// without them).
//
// Concept: 一隻愛寫程式的小狐狸 — a round, cheerful little fox who loves
// to code. Warm yellow-orange body, tall pointy ears with cream inner
// ears, cream belly and cheeks, SMALL friendly oval eyes (never big starry
// eyes — the old 阿橘 was rejected for looking scary), small brown nose,
// soft smile, orange blush, bushy tail with a cream tip, small warm orange
// scarf. Renaming: change MASCOT_NAME / MASCOT_NAME_EN in src/lib/mascot.ts
// (NOT here — see the note above the imports).
//
// Variants → DEMO pose (thinking/pointing are CSS tricks on the coding/
// hero poses, so they need no extra images; peeking reuses hero):
//   "wave" (waving hello, hero) → hero, "coding" (with laptop, admin) →
//   coding, "sleeping" (cooling / waiting states) → sleep, "happy" (empty
//   states, success screens) → cheer, "thinking" (hand on chin + thought
//   bubble — the pet widget's "let me think" state) → coding + static "?" bubble,
//   "pointing" (recommending something) → hero,
//   "celebrating" (both arms up — click reactions) → cheer,
//   "peeking" (the pet widget's minimized state) → hero.
// Seasonal variants (christmas / halloween / premium illustrations with
// hats and outfits) are no longer selected: the theme system was removed
// 2026-12-06 (redesign v3), so the base look is always used. The seasonal
// PNG files still exist in public/mascot/; the nightcap rule below still
// applies to the sleeping variant.

import { useCallback, useState, type KeyboardEvent } from "react";
import { Heart, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";

export type MascotVariant = "wave" | "coding" | "sleeping" | "happy" | "thinking" | "pointing" | "celebrating" | "peeking";
type MascotProps = {
  variant?: MascotVariant;
  size?: number;
  className?: string;
  title?: string;
  interactive?: boolean;
  locale?: Locale;
};

/** DEMO pose behind each repo variant. */
type MascotPose = "hero" | "coding" | "sleep" | "cheer";

const VARIANT_POSE: Record<MascotVariant, MascotPose> = {
  wave: "hero",
  coding: "coding",
  sleeping: "sleep",
  happy: "cheer",
  thinking: "coding",
  pointing: "hero",
  celebrating: "cheer",
  peeking: "hero",
};

/** Resolve one variant to its PNG in public/mascot/. (Seasonal
 * variants — -christmas / -halloween / -premium — are no longer selected:
 * the theme system was removed 2026-12-06, so the base look is always
 * used. The seasonal PNG files still exist in public/mascot/.) */
export function mascotSrc(variant: MascotVariant): string {
  return `/mascot/aju-${VARIANT_POSE[variant]}.png`;
}

export default function Mascot({
  variant = "wave",
  size = 120,
  className,
  title,
  interactive = true,
  locale,
}: MascotProps) {
  const [popKey, setPopKey] = useState(0);
  const label = title ?? (locale === "zh-TW" ? `${MASCOT_NAME} (${MASCOT_NAME_EN})` : MASCOT_NAME_EN);
  const sleeping = variant === "sleeping";
  const src = mascotSrc(variant);

  const pop = useCallback(() => {
    if (!interactive) return;
    setPopKey((k) => k + 1);
  }, [interactive]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    pop();
  }, [interactive, pop]);

  const rootClass = [
    "relative inline-block",
    interactive ? "cursor-pointer" : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <div
      className={rootClass}
      style={{ width: size, height: size }}
      role="img"
      aria-label={label}
      title={title}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? pop : undefined}
      onKeyDown={onKeyDown}
    >
      <span key={popKey} className={`${popKey > 0 ? "mascot-pop " : ""}block h-full w-full`}>
        <img
          src={src}
          alt=""
          aria-hidden="true"
          className="mascot-shadow block h-full w-full object-contain"
          draggable={false}
        />
      </span>
      {sleeping && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[6%] top-0 font-bold text-accent"
        >
          <span className="inline-block text-xl">z</span>
          <span className="ml-0.5 inline-block text-sm">
            z
          </span>
        </span>
      )}
      {variant === "thinking" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-line bg-card text-sm font-bold text-accent shadow-soft"
        >
          ?
        </span>
      )}
      {popKey > 0 && (
        <span key={`spark-${popKey}`} aria-hidden="true" className="pointer-events-none absolute inset-0">
          <Heart
            size={22}
            fill="currentColor"
            className="mascot-spark absolute left-1/2 top-0 -ml-[11px] text-accent"
          />
          <Sparkles
            size={18}
            className="mascot-spark absolute left-[10%] top-[16%] text-[#ff9f1c]"
            style={{ animationDelay: "0.08s" }}
          />
          <Sparkles
            size={16}
            className="mascot-spark absolute right-[10%] top-[12%] text-[#ffb020]"
            style={{ animationDelay: "0.16s" }}
          />
        </span>
      )}
    </div>
  );
}

/** Small sleeping mascot used next to cooling/waking demo badges. */
export function SleepingMini({ size = 28, locale }: { size?: number; locale?: Locale }) {
  return <Mascot variant="sleeping" size={size} locale={locale} title={locale === "zh-TW" ? `${MASCOT_NAME}正在等連結暖機` : `${MASCOT_NAME_EN} is waiting for the demo link to warm up`} />;
}
