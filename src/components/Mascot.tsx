"use client";

// 阿狐 (A-Hu) — the WEIYUEN.DEV brand mascot (replaces 阿橘, 2026-12-01).
//
// A lightweight, image-free CSS 3D mascot: layered CSS 3D primitives
// (positioned spans in .aju-model, styled in src/app/globals.css) instead
// of SVG or raster artwork, so it is immediately usable, fast on mobile,
// and keeps the existing variant/season API intact. The paid GLB
// generation route is currently unavailable because the account is 67
// credits short.
//
// Concept: 一隻愛寫程式的小狐狸 — a round, cheerful little fox who loves
// to code. Warm yellow-orange body, tall pointy ears with cream inner
// ears, cream belly and cheeks, SMALL friendly oval eyes (never big starry
// eyes — the old 阿橘 was rejected for looking scary), small brown nose,
// soft smile, orange blush, bushy tail with a cream tip, small warm orange
// scarf. Renaming: change MASCOT_NAME / MASCOT_NAME_EN in src/lib/mascot.ts
// (NOT here — see the note above the imports).
//
// Variants: "wave" (waving hello, hero), "coding" (with laptop, admin),
// "sleeping" (cooling / waiting states, e.g. a demo link warming up),
// "happy" (empty states, success screens),
// "thinking" (hand on chin + thought bubble — the pet widget's "let me
// think" state), "pointing" (pointing at a recommendation),
// "celebrating" (both arms up + confetti — click reactions), "peeking"
// (peeking over a ledge — the pet widget's minimized state).
// `season` dresses 阿狐 up with the site theme as a fully integrated
// model, following the APPROVED fox three-view sheet (2026-12-01):
//   "christmas" — Santa hat + red scarf + red coat with gold buttons;
//     the fox's tall ears POKE THROUGH the hat (dome drawn behind the
//     ears, brim below them) — the old "sprout peeks out" rule is gone
//     (no sprout anymore).
//   "halloween" — tilted witch hat BETWEEN the ears (orange band + gold
//     buckle) + black cape; no sprout.
//   "premium" — black vest + white shirt collar + black bow tie + gold
//     buttons; the base orange scarf stays hidden under the vest.
//   "cute" and the festival seasons — the base look: small warm orange
//     scarf, no hat (festival hats: 福 hat / lantern / dragon / moon).
// Sleeping keeps its cream nightcap in every season: the nightcap
// REPLACES the seasonal hat, never the outfit (the ears poke through it).
// The base model is IDENTICAL in every season — only the integrated
// costume changes. Never an overlay layer.
// The CSS 3D styles in globals.css were wiped by the festival push
// (f4494591, pushed from a stale copy) and restored + fox-ified together
// with this component on 2026-12-01 — if the mascot ever renders unstyled,
// check that the `.aju-*` rules are present in src/app/globals.css.
//
// Animation: CSS keyframes in globals.css — gentle idle sway on the model,
// blinking eyes, waving arm (wave), typing laptop + blinking cursor
// (coding), floating Z's (sleeping), squash-and-stretch bounce (happy),
// thought bubble (thinking), pointing nudge (pointing), confetti twinkle
// (celebrating), peeking sway (peeking). Clicking 阿狐 makes it do a happy
// little jump (and flash happy eyes for a moment). All motion is disabled
// under prefers-reduced-motion by the global rule in globals.css.
//
// Locale: pass `locale` so the accessible name never shows Chinese on the
// English site — en renders "A-Hu", zh-TW renders "阿狐 (A-Hu)". When the
// prop is omitted the safe default is "A-Hu".

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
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

const seasonNames: Partial<Record<ThemeSeason, string>> = {
  "spring-festival": "spring-festival",
  lantern: "lantern",
  "dragon-boat": "dragon-boat",
  "mid-autumn": "mid-autumn",
  christmas: "christmas",
  halloween: "halloween",
  premium: "premium",
};

export default function Mascot({
  variant = "wave",
  season = "cute",
  size = 120,
  className,
  title,
  interactive = true,
  locale,
}: MascotProps) {
  const [boing, setBoing] = useState(false);
  const boingTimer = useRef<number | null>(null);
  const label = title ?? (locale === "zh-TW" ? `${MASCOT_NAME} (${MASCOT_NAME_EN})` : MASCOT_NAME_EN);
  const seasonClass = seasonNames[season] ?? "cute";
  const sleeping = variant === "sleeping";

  const jump = useCallback(() => {
    if (!interactive) return;
    setBoing(false);
    if (boingTimer.current) window.clearTimeout(boingTimer.current);
    boingTimer.current = window.setTimeout(() => setBoing(true), 30);
  }, [interactive]);

  const onKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    jump();
  }, [interactive, jump]);

  const rootClass = [
    "aju-mascot",
    `aju-${variant}`,
    `aju-season-${seasonClass}`,
    interactive ? "mascot-clickable" : "",
    boing ? "mascot-boing" : "",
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
      onClick={interactive ? jump : undefined}
      onKeyDown={onKeyDown}
      onAnimationEnd={(event) => {
        if (event.currentTarget === event.target && event.animationName === "mascot-boing") setBoing(false);
      }}
    >
      <div className="aju-scene" aria-hidden="true">
        <span className="aju-spark aju-spark-left" />
        <span className="aju-spark aju-spark-right" />
        {sleeping && <span className="aju-zzz">Z<span>z</span></span>}
        <div className="aju-model">
          <span className="aju-tail" />
          <span className="aju-leg aju-leg-left" />
          <span className="aju-leg aju-leg-right" />
          <span className="aju-arm aju-arm-left" />
          <span className={`aju-arm aju-arm-right ${variant === "pointing" ? "aju-pointing-arm" : ""}`} />
          <span className="aju-body" />
          {/* Fox ears: tall and pointy, always visible in every season —
              they poke through the Santa hat and the nightcap, and frame
              the witch hat between them. Never covered by a hat. */}
          <span className="aju-ear aju-ear-left" />
          <span className="aju-ear aju-ear-right" />
          {/* Seasonal hats — the nightcap replaces the hat while sleeping. */}
          {season === "christmas" && !sleeping && <span className="aju-santa-hat" />}
          {season === "halloween" && !sleeping && <span className="aju-witch-hat" />}
          {season === "spring-festival" && !sleeping && <span className="aju-festival-hat">福</span>}
          {sleeping && <span className="aju-nightcap" />}
          {/* Seasonal outfits — kept while sleeping (only the hat swaps). */}
          {season === "christmas" && <span className="aju-coat" />}
          {season === "premium" && <span className="aju-vest" />}
          {season === "premium" && <span className="aju-bowtie" />}
          {season === "christmas" && <span className="aju-scarf" />}
          {(season === "cute" || season === "spring-festival" || season === "lantern" || season === "dragon-boat" || season === "mid-autumn") && <span className="aju-scarf-base" />}
          {season === "halloween" && <span className="aju-cape" />}
          {season === "lantern" && <span className="aju-lantern" />}
          {season === "dragon-boat" && <span className="aju-dragon" />}
          {season === "mid-autumn" && <span className="aju-moon" />}
          <span className="aju-eye aju-eye-left" />
          <span className="aju-eye aju-eye-right" />
          <span className="aju-blush aju-blush-left" />
          <span className="aju-blush aju-blush-right" />
          <span className="aju-mouth" />
          {variant === "coding" && <span className="aju-laptop"><b>&lt;/&gt;</b><i /></span>}
          {variant === "thinking" && <span className="aju-thought">?</span>}
          {variant === "celebrating" && <span className="aju-confetti">✦</span>}
        </div>
        {variant === "peeking" && <span className="aju-ledge" />}
      </div>
    </div>
  );
}

/** Small sleeping mascot used next to cooling/waking demo badges. */
export function SleepingMini({ size = 28, locale }: { size?: number; locale?: Locale }) {
  return <Mascot variant="sleeping" size={size} locale={locale} title={locale === "zh-TW" ? `${MASCOT_NAME}正在等連結暖機` : `${MASCOT_NAME_EN} is waiting for the demo link to warm up`} />;
}
