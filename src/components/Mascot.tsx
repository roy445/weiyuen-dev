"use client";

// 阿橘 (A-Ju) — the WEIYUEN.DEV brand mascot.
//
// Concept: 一顆愛寫程式的小橘子 — a round, cheerful little orange who loves
// to code. Warm yellow-orange body, tiny laptop / `</>` details.
// Renaming: change MASCOT_NAME / MASCOT_NAME_EN in src/lib/mascot.ts
// (NOT here — see the note above the imports); the art itself lives in
// this file and public/mascot.svg.
// To replace the mascot entirely, swap this component and public/mascot.svg.
//
// Variants: "wave" (waving hello, hero), "coding" (with laptop, admin),
// "sleeping" (cooling / waiting states, e.g. a demo link warming up),
// "happy" (empty states, success screens),
// "thinking" (hand on chin + thought bubble — the pet widget's "let me
// think" state), "pointing" (pointing at a recommendation),
// "celebrating" (both arms up + confetti — click reactions), "peeking"
// (peeking over a ledge — the pet widget's minimized state).
// All variants are hand-drawn inline SVG — no image files, no dependencies.
// `season` dresses 阿橘 up with the site theme: "christmas" Santa hat,
// "halloween" witch hat, "premium" navy bow tie, "cute" sprout as usual.
//
// Animation: CSS keyframes in globals.css — gentle bobbing on every variant,
// blinking eyes, waving arm (wave), typing laptop + blinking cursor (coding),
// floating Z's (sleeping), squash-and-stretch bounce (happy), thought bubble
// (thinking), pointing nudge (pointing), confetti twinkle (celebrating),
// peeking sway (peeking). Clicking 阿橘 makes it do a happy little jump
// (and flash happy eyes for a moment). All motion is disabled under
// prefers-reduced-motion by the global rule in globals.css.
// public/mascot.svg carries the same bob / wave / blink as embedded CSS so
// the standalone file moves too.
//
// Locale: pass `locale` so the accessible name never shows Chinese on the
// English site — en renders "A-Ju", zh-TW renders "阿橘 (A-Ju)". When the
// prop is omitted the safe default is "A-Ju".

import { useCallback, useRef, useState, type AnimationEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import type { ThemeId } from "@/lib/theme";

export type MascotVariant = "wave" | "coding" | "sleeping" | "happy" | "thinking" | "pointing" | "celebrating" | "peeking";
/** The site theme dresses 阿橘 up: christmas = Santa hat, halloween = witch
    hat, premium = neat navy bow tie, cute = sprout as usual. */
export type ThemeSeason = ThemeId;

const BODY = "#FF9F1C";
const BODY_LIGHT = "#FFC93C";
const BODY_DARK = "#EA7A28";
const INK = "#3D2C1E";
const BLUSH = "#FFB27A";
const LAPTOP = "#FFF8EC";
const SCREEN = "#FFE08A";

function Face({ sleeping, happy }: { sleeping?: boolean; happy?: boolean }) {
  if (sleeping) {
    // Closed sleepy eyes + small "o" mouth.
    return (
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M78 108 Q 86 114 94 108" />
        <path d="M126 108 Q 134 114 142 108" />
        <ellipse cx="110" cy="128" rx="5" ry="6" fill={INK} stroke="none" />
      </g>
    );
  }
  if (happy) {
    // Happy closed eyes (⌒ ⌒) + open smile.
    return (
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M76 106 Q 86 96 96 106" />
        <path d="M124 106 Q 134 96 144 106" />
        <path d="M96 124 Q 110 140 124 124" />
      </g>
    );
  }
  // Default open eyes + smile. Big round eyes with two highlights and tiny
  // lashes (the cute DEMO look); the eyes live in their own group so the
  // CSS blink (a quick scaleY squash) only affects them, not the smile.
  return (
    <g>
      <g className="mascot-eyes">
        <ellipse cx="86" cy="106" rx="7.5" ry="10" fill={INK} />
        <ellipse cx="134" cy="106" rx="7.5" ry="10" fill={INK} />
        <circle cx="88.5" cy="102" r="2.6" fill="#FFF8EC" />
        <circle cx="136.5" cy="102" r="2.6" fill="#FFF8EC" />
        <circle cx="83.5" cy="109" r="1.4" fill="#FFF8EC" />
        <circle cx="131.5" cy="109" r="1.4" fill="#FFF8EC" />
      </g>
      {/* Tiny eyelashes above the outer eye corners. */}
      <g stroke={INK} strokeWidth="2.5" strokeLinecap="round" fill="none">
        <path d="M76 96 L 72 91" />
        <path d="M82 94 L 80 88" />
        <path d="M144 96 L 148 91" />
        <path d="M138 94 L 140 88" />
      </g>
      <path d="M94 124 Q 110 138 126 124" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
    </g>
  );
}

function Blush() {
  return (
    <g fill={BLUSH} opacity="0.95">
      <ellipse cx="66" cy="122" rx="11" ry="6.5" />
      <ellipse cx="154" cy="122" rx="11" ry="6.5" />
    </g>
  );
}

// Tiny green sprout on top of the orange — the "just picked, still growing" bit.
function Sprout() {
  return (
    <g>
      <path d="M110 34 Q 110 20 110 14" stroke="#5FA87C" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M110 22 Q 90 8 80 20 Q 94 34 110 22" fill="#8CC9A8" stroke="#5FA87C" strokeWidth="2" />
      <path d="M110 20 Q 130 4 140 18 Q 126 32 110 20" fill="#8CC9A8" stroke="#5FA87C" strokeWidth="2" />
    </g>
  );
}

// Seasonal accessories — 阿橘 dresses up with the site theme.
// christmas: a Santa hat (red + white trim + pompom). halloween: a witch
// hat (dark plum + orange band). premium: a neat navy bow tie. The hats
// sit where the sprout is, so the sprout hides underneath them.
function SeasonalHat({ season }: { season: ThemeSeason }) {
  if (season === "christmas") {
    return (
      <g>
        <path d="M52 62 Q 60 18 108 22 Q 150 26 158 58 L 168 66 Q 110 44 52 62" fill="#C0392B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M50 62 Q 110 40 170 64 L 168 74 Q 110 52 52 74 Z" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
        <circle cx="164" cy="62" r="10" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
      </g>
    );
  }
  if (season === "halloween") {
    return (
      <g>
        <path d="M42 66 Q 110 52 178 66 L 186 72 Q 110 58 34 72 Z" fill="#4A2C6B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M74 62 Q 84 8 110 6 Q 138 8 146 62 Q 110 50 74 62" fill="#4A2C6B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M80 44 Q 110 34 140 44 L 138 56 Q 110 46 82 56 Z" fill="#F97316" stroke={INK} strokeWidth="2.5" />
      </g>
    );
  }
  return null;
}

function PremiumBowTie() {
  return (
    <g>
      <path d="M110 154 L 88 144 L 88 166 Z" fill="#1F2A44" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M110 154 L 132 144 L 132 166 Z" fill="#1F2A44" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="110" cy="155" r="5" fill="#1F2A44" stroke={INK} strokeWidth="2.5" />
    </g>
  );
}

export default function Mascot({
  variant = "wave",
  season = "cute",
  size = 120,
  className,
  title,
  interactive = true,
  locale,
}: {
  variant?: MascotVariant;
  season?: ThemeSeason;
  size?: number;
  className?: string;
  title?: string;
  /** Clicking 阿橘 makes it jump happily. Turn off for purely decorative spots. */
  interactive?: boolean;
  /** Locale for the accessible name: en renders "A-Ju" (no CJK), zh-TW renders "阿橘 (A-Ju)". Defaults to "A-Ju". */
  locale?: Locale;
}) {
  const sleeping = variant === "sleeping";
  const happy = variant === "happy" || variant === "celebrating";
  const peeking = variant === "peeking";
  const [boing, setBoing] = useState(false);
  const boingTimer = useRef<number | null>(null);

  // Restart the one-shot jump animation even on rapid clicks: drop the class,
  // let React paint, then add it back.
  const jump = useCallback(() => {
    if (!interactive) return;
    setBoing(false);
    if (boingTimer.current) window.clearTimeout(boingTimer.current);
    boingTimer.current = window.setTimeout(() => setBoing(true), 30);
  }, [interactive]);

  // Only the finite jump animation ever ends (the idle ones run forever),
  // so this fires exactly once per jump.
  const onBoingEnd = useCallback((e: AnimationEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget) setBoing(false);
  }, []);

  // Gentle bob for every variant; happy gets the big squash-and-stretch
  // bounce instead (sleeping's bob reads as slow breathing).
  const bodyMotion = happy ? "mascot-happy-bounce" : "mascot-bob";

  // The body artwork, shared by every variant. Peeking renders the same
  // artwork shifted down behind a ledge (see below).
  const inner = (
    <>
      {/* Feet */}
      <ellipse cx="86" cy="200" rx="14" ry="7" fill={BODY_DARK} />
      <ellipse cx="134" cy="200" rx="14" ry="7" fill={BODY_DARK} />
      {/* Right arm: pointing (pointing variant), waving (wave), raised
          (happy / celebrating), resting otherwise. */}
      {variant === "pointing" ? (
        <g className="mascot-point-arm">
          <path d="M158 126 L 190 122" stroke={BODY_DARK} strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="194" cy="122" r="10" fill={BODY} stroke={BODY_DARK} strokeWidth="3" />
          <path d="M206 116 l 8 0 M206 122 l 10 0 M206 128 l 8 0" stroke={BODY_DARK} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g className={variant === "wave" || variant === "celebrating" ? "mascot-wave-arm" : undefined}>
          <path d="M158 128 Q 186 116 188 88" stroke={BODY_DARK} strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="188" cy="82" r="11" fill={BODY} stroke={BODY_DARK} strokeWidth="3" />
        </g>
      )}
      {/* Left arm: hand on chin (thinking), resting otherwise. */}
      {variant === "thinking" ? (
        <g>
          <path d="M62 128 Q 42 122 52 100" stroke={BODY_DARK} strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="54" cy="96" r="10" fill={BODY} stroke={BODY_DARK} strokeWidth="3" />
        </g>
      ) : (
        <path d="M62 128 Q 40 140 38 158" stroke={BODY_DARK} strokeWidth="10" strokeLinecap="round" fill="none" />
      )}
      {/* Body: a round little orange */}
      <circle cx="110" cy="118" r="78" fill={BODY} stroke={INK} strokeWidth="4" />
      <path d="M52 96 Q 66 44 110 40 Q 154 44 168 96 Q 140 66 110 66 Q 80 66 52 96" fill={BODY_LIGHT} opacity="0.7" />
      {/* Belly patch */}
      <ellipse cx="110" cy="168" rx="34" ry="18" fill="#FFD08A" opacity="0.55" />
      {/* Seasonal dress-up: a hat covers the sprout; the premium bow tie
          sits under the chin instead. */}
      {season === "christmas" || season === "halloween" ? <SeasonalHat season={season} /> : <Sprout />}
      {season === "premium" ? <PremiumBowTie /> : null}
      <Blush />
      {/* While jumping, 阿橘 flashes happy eyes for a moment. */}
      <Face sleeping={sleeping} happy={happy || boing} />
      {/* Sleeping cap */}
      {sleeping ? (
        <g>
          <path d="M48 66 Q 70 30 110 30 Q 150 30 172 66 Q 140 50 110 50 Q 80 50 48 66" fill="#FFE08A" stroke={INK} strokeWidth="3" />
          <circle cx="172" cy="62" r="9" fill="#FFE08A" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
      {/* Coding laptop (coding variant): tiny laptop with </> on screen.
          The laptop hops as if typing; the cursor blinks. */}
      {variant === "coding" ? (
        <g className="mascot-typing">
          <rect x="72" y="140" width="76" height="48" rx="8" fill={LAPTOP} stroke={INK} strokeWidth="3" />
          <rect x="80" y="148" width="60" height="28" rx="4" fill={SCREEN} />
          <text x="110" y="168" textAnchor="middle" fontSize="15" fontWeight="bold" fill={INK} fontFamily="monospace">&lt;/&gt;</text>
          <rect x="128" y="156" width="6" height="14" rx="1" fill={INK} className="mascot-caret" />
          <path d="M64 196 L 156 196" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : null}
      {/* Happy / celebrating: left arm up too. */}
      {happy ? (
        <g>
          <path d="M62 128 Q 38 112 36 92" stroke={BODY_DARK} strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="36" cy="86" r="10" fill={BODY} stroke={BODY_DARK} strokeWidth="3" />
        </g>
      ) : null}
      {/* Thinking: a little thought bubble with a "?". */}
      {variant === "thinking" ? (
        <g className="mascot-think-bubble">
          <circle cx="166" cy="54" r="5" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
          <circle cx="180" cy="40" r="7" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
          <ellipse cx="196" cy="20" rx="17" ry="13" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
          <text x="196" y="25" textAnchor="middle" fontSize="15" fontWeight="bold" fill={INK}>?</text>
        </g>
      ) : null}
      {/* Celebrating: twinkling confetti around. */}
      {variant === "celebrating" ? (
        <g className="mascot-confetti">
          <circle cx="34" cy="70" r="4" fill={BODY_DARK} />
          <circle cx="196" cy="120" r="4" fill={BODY} stroke={BODY_DARK} strokeWidth="2" />
          <path d="M28 130 l 0 10 M23 135 l 10 0" stroke={BODY_DARK} strokeWidth="3" strokeLinecap="round" />
          <path d="M192 160 l 0 10 M187 165 l 10 0" stroke={BODY_DARK} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : null}
    </>
  );

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 220 220"
      role="img"
      aria-label={title ?? (locale === "zh-TW" ? `${MASCOT_NAME} (${MASCOT_NAME_EN})` : MASCOT_NAME_EN)}
      className={[className, interactive ? "mascot-clickable" : "", boing ? "mascot-boing" : ""].filter(Boolean).join(" ") || undefined}
      onClick={interactive ? jump : undefined}
      onAnimationEnd={onBoingEnd}
    >
      {/* Doodle sparkles around the mascot */}
      <g stroke={BODY_DARK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M30 52 l 0 14 M23 59 l 14 0" />
        <path d="M192 44 l 0 12 M186 50 l 12 0" />
        <path d="M196 150 q 4 4 8 0 q -4 -4 -8 0" fill={BODY_DARK} stroke="none" />
      </g>
      {sleeping ? (
        <g fill={BODY_DARK} fontSize="20" fontWeight="bold">
          <text x="172" y="52" className="mascot-z1">Z</text>
          <text x="186" y="34" fontSize="15" className="mascot-z2">z</text>
        </g>
      ) : null}
      {peeking ? (
        <>
          {/* Peeking: the body sways side to side behind a static ledge,
              so only the top of the head, sprout and eyes show. */}
          <g className="mascot-peek-sway"><g transform="translate(0 34)" className={bodyMotion}>{inner}</g></g>
          <rect x="6" y="166" width="208" height="54" rx="24" fill="#FFF8EC" stroke={INK} strokeWidth="4" />
        </>
      ) : (
        <g className={bodyMotion}>{inner}</g>
      )}
    </svg>
  );
}

/** Small inline sleeping mini-mascot, used next to cooling/waking demo badges. */
export function SleepingMini({ size = 28, locale }: { size?: number; locale?: Locale }) {
  return <Mascot variant="sleeping" size={size} locale={locale} title={locale === "zh-TW" ? `${MASCOT_NAME}正在等連結暖機` : `${MASCOT_NAME_EN} is waiting for the demo link to warm up`} />;
}
