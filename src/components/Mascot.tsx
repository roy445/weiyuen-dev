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
//   bubble — the pet widget's "let me think" state) → coding + "?" bubble,
//   "pointing" (leaning at a recommendation) → hero + lean,
//   "celebrating" (both arms up — click reactions) → cheer,
//   "peeking" (the pet widget's minimized state) → hero.
// `season` picks the seasonal illustration, following the APPROVED fox
// three-view sheet (2026-12-01); every seasonal variant is its own
// standalone drawing (integrated outfit, never a sticker overlay):
//   "christmas" — Santa hat with the ears poking THROUGH it + red scarf +
//     red coat with 2 gold buttons; sleeping wears a red nightcap instead.
//   "halloween" — tilted witch hat BETWEEN the tall ears (orange band +
//     gold buckle) + black cape; sleeping wears a dark-purple nightcap.
//   "premium" — black vest + white shirt collar + black bow tie + 3 gold
//     buttons; sleeping wears a black nightcap instead.
//   "cute" and the festival seasons (spring-festival / lantern /
//     dragon-boat / mid-autumn) — the base look: small warm orange scarf,
//     no hat. There are no separate festival PNGs; the festival seasons
//     reuse the cute illustrations.
// Sleeping keeps its nightcap in every season: the nightcap REPLACES the
// seasonal hat, never the outfit (the outfit stays on).
//
// Animation: layered CSS keyframes in globals.css (ported from the DEMO's
// theme.css) — the wrapper floats, a pose layer gestures (hero waves,
// coding types, sleep breathes, cheer bounces), and the image itself does
// a periodic squash "blink". Clicking 阿狐 plays a happy pop with
// sparkles (Heart/Sparkles). All motion is disabled under
// prefers-reduced-motion by the global rule in globals.css.
//
// Locale: pass `locale` so the accessible name never shows Chinese on the
// English site — en renders "A-Hu", zh-TW renders "阿狐 (A-Hu)". When the
// prop is omitted the safe default is "A-Hu".

import { useCallback, useState, type KeyboardEvent } from "react";
import { Heart, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import type { ThemeId } from "@/lib/theme";

export type MascotVariant = "wave" | "coding" | "sleeping" | "happy" | "thinking" | "pointing" | "celebrating" | "peeking";
export type ThemeSeason = ThemeId;

type MascotProps = {
  variant?: MascotVariant;
  season?: ThemeSeason;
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

/** Seasonal filename suffix; festival seasons reuse the cute (default) PNGs. */
const SEASON_SUFFIX: Partial<Record<ThemeSeason, string>> = {
  christmas: "-christmas",
  halloween: "-halloween",
  premium: "-premium",
};

/** Pose gesture layer (globals.css, ported from the DEMO). */
const POSE_ANIM: Record<MascotPose, string> = {
  hero: "mascot-wave",
  coding: "mascot-type",
  sleep: "mascot-breathe",
  cheer: "mascot-cheer",
};

/** Resolve one variant × season to its PNG in public/mascot/. */
export function mascotSrc(variant: MascotVariant, season: ThemeSeason): string {
  const pose = VARIANT_POSE[variant];
  const suffix = SEASON_SUFFIX[season] ?? "";
  return `/mascot/aju-${pose}${suffix}.png`;
}

export default function Mascot({
  variant = "wave",
  season = "cute",
  size = 120,
  className,
  title,
  interactive = true,
  locale,
}: MascotProps) {
  const [popKey, setPopKey] = useState(0);
  const label = title ?? (locale === "zh-TW" ? `${MASCOT_NAME} (${MASCOT_NAME_EN})` : MASCOT_NAME_EN);
  const pose = VARIANT_POSE[variant];
  const sleeping = variant === "sleeping";
  const src = mascotSrc(variant, season);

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
      <span className="mascot-float block h-full w-full">
        <span key={popKey} className={`${popKey > 0 ? "mascot-pop " : ""}block h-full w-full`}>
          <span className={`${POSE_ANIM[pose]} block h-full w-full ${variant === "pointing" ? "mascot-lean" : ""}`}>
            <img
              src={src}
              alt=""
              aria-hidden="true"
              className="mascot-blink mascot-shadow block h-full w-full object-contain"
              draggable={false}
            />
          </span>
        </span>
      </span>
      {sleeping && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[6%] top-0 font-bold text-accent"
        >
          <span className="mascot-zzz inline-block text-xl">z</span>
          <span className="mascot-zzz ml-0.5 inline-block text-sm" style={{ animationDelay: "1.1s" }}>
            z
          </span>
        </span>
      )}
      {variant === "thinking" && (
        <span
          aria-hidden="true"
          className="mascot-think-bubble pointer-events-none absolute -left-1 top-0 z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 border-line bg-card text-sm font-bold text-accent shadow-soft"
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
