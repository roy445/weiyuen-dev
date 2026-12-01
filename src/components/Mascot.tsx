"use client";

// 阿橘 (A-Ju) — a lightweight, image-free CSS 3D mascot.
//
// The paid GLB generation route is currently unavailable because the account
// is 67 credits short. This implementation deliberately uses layered CSS 3D
// primitives instead of SVG or raster artwork, so it is immediately usable,
// fast on mobile, and keeps the existing variant/season API intact.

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
        {variant === "sleeping" && <span className="aju-zzz">Z<span>z</span></span>}
        <div className="aju-model">
          <span className="aju-leg aju-leg-left" />
          <span className="aju-leg aju-leg-right" />
          <span className="aju-arm aju-arm-left" />
          <span className={`aju-arm aju-arm-right ${variant === "pointing" ? "aju-pointing-arm" : ""}`} />
          <span className="aju-body" />
          {season !== "halloween" && <span className="aju-leaf aju-leaf-left" />}
          {season !== "halloween" && <span className="aju-leaf aju-leaf-right" />}
          {season === "christmas" && <span className="aju-santa-hat" />}
          {season === "halloween" && <span className="aju-witch-hat" />}
          {season === "spring-festival" && <span className="aju-festival-hat">福</span>}
          {season === "premium" && <span className="aju-bowtie" />}
          {season === "christmas" && <span className="aju-scarf" />}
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
