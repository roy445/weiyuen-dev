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
// `season` dresses 阿橘 up with the site theme as a fully integrated
// model, following the APPROVED three-view sheets (2026-11-30, all four
// locked: base / Christmas / Halloween v5 / premium):
//   "christmas" — Santa hat (dome + brim + pom-pom) + red scarf + red
//     coat with gold buttons; the sprout PEEKS OUT from behind the hat
//     at the upper-left, exactly as in the approved sheet.
//   "halloween" — witch hat worn TILTED to one side (brim low on the
//     left, cone flopping left) + black cape with a pointed collar; the
//     sprout is COMPLETELY HIDDEN under the hat — never visible.
//   "premium" — black vest + white shirt collar + black bow tie + gold
//     buttons; sprout as usual.
//   "cute" — sprout as usual.
// The base model (round body, smaller softer starry eyes — eye fix
// 2026-11-30, r 17 → 11 — smile, blush) is
// IDENTICAL in every season — only the integrated costume changes. Never
// an overlay layer (see the note above SantaHatBack). Base redrawn
// 2026-11-30 from the approved base three-view sheet (front view):
// big starry eyes, large warm blush, broad two-leaf sprout, stubby
// filled arms + short stub legs, warm dark-brown outline, shaded
// bottom band. The old base (small oval eyes with lashes, thin line
// arms, dark ellipse feet) did not match the sheet.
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
/** The site theme dresses 阿橘 up (approved three-view sheets, 2026-11-30):
    christmas = Santa hat + red scarf + red coat (sprout peeking out),
    halloween = tilted witch hat + black cape (sprout fully hidden),
    premium = black vest + white collar + black bow tie, cute = sprout. */
export type ThemeSeason = ThemeId;

const BODY = "#FF9F1C";
const BODY_LIGHT = "#FFC93C";
const BODY_DARK = "#EA7A28";
// Warm dark-brown outline of the approved base sheet (front view): the
// sheet's outline is a reddish brown, not near-black — it is what makes
// the round body read as a little orange rather than a cartoon ball.
const OUTLINE = "#7C3410";
const INK = "#3D2C1E";
const BLUSH = "#FF9A5C";
const LAPTOP = "#FFF8EC";
const SCREEN = "#FFE08A";

// BASE MODEL — redrawn 2026-11-30 from the APPROVED base three-view sheet
// (front view, left figure): round chubby body, smaller softer starry
// eyes — eye fix 2026-11-30 (Wei: the r=17 eyes were too big and too
// black, they looked scary): radius 11, black with a small white 4-point
// sparkle + a tinier sparkle + a warm orange crescent at the bottom of
// each eye — large warm blush ovals
// below the eyes, a small open smile, a broad two-leaf sprout, stubby
// filled arms at the sides and short stub legs under the body, warm
// orange with a dark-brown outline and a darker-orange shaded band at
// the bottom of the body. The previous base (small vertical-oval eyes
// with lashes, thin line arms, dark ellipse feet, pale blush, thin
// sprout) did NOT match the sheet — that was the bug this redraw fixes.
// The base is IDENTICAL in every season; only the integrated costume
// (see the seasonal components below) changes.
function StarSparkle({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  // A 4-point star: two overlapping diamonds read as one sparkle.
  return (
    <path
      d={`M ${cx} ${cy - r} L ${cx + r * 0.28} ${cy - r * 0.28} L ${cx + r} ${cy} L ${cx + r * 0.28} ${cy + r * 0.28} L ${cx} ${cy + r} L ${cx - r * 0.28} ${cy + r * 0.28} L ${cx - r} ${cy} L ${cx - r * 0.28} ${cy - r * 0.28} Z`}
      fill="#FFFFFF"
    />
  );
}

// One starry eye, centred at (cx, cy), radius 11 — SMALLER and softer
// than the first redraw (2026-11-30 eye fix, Wei's call: the r=17 eyes
// were too big and too black, they looked scary). Diameter is ~35%
// smaller (34 → 22); the white sparkles shrank with it (large r 8 → 4.5,
// small r 4 → 2.5) and the extra shine dot was dropped, so the eyes read
// friendly instead of staring. Same centres (84/136, 106) and same
// construction: black eye, white crescent upper-left, warm orange
// crescent along the bottom.
function StarryEye({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <defs>
        <clipPath id={`aju-eye-${cx}`}>
          <circle cx={cx} cy={cy} r="11" />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r="11" fill="#1B120C" />
      <g clipPath={`url(#aju-eye-${cx})`}>
        {/* White crescent, upper-left. */}
        <path d={`M ${cx - 10} ${cy - 4} Q ${cx - 8} ${cy - 10} ${cx - 1} ${cy - 10} Q ${cx - 6} ${cy - 6} ${cx - 7} ${cy - 1} Z`} fill="#FFFFFF" opacity="0.95" />
        {/* Warm orange crescent along the bottom of the eye. */}
        <path d={`M ${cx - 10} ${cy + 5} Q ${cx} ${cy + 11} ${cx + 10} ${cy + 5} Q ${cx} ${cy + 8} ${cx - 10} ${cy + 5} Z`} fill="#E8734A" />
        <ellipse cx={cx} cy={cy + 9.5} rx="6.5" ry="2.5" fill="#C75B2A" opacity="0.7" />
      </g>
      <StarSparkle cx={cx - 1} cy={cy - 2} r={4.5} />
      <StarSparkle cx={cx + 5} cy={cy + 5} r={2.5} />
    </g>
  );
}

function Face({ sleeping, happy }: { sleeping?: boolean; happy?: boolean }) {
  if (sleeping) {
    // Closed sleepy eyes + small "o" mouth, at the starry-eye centres.
    return (
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M70 106 Q 84 114 98 106" />
        <path d="M122 106 Q 136 114 150 106" />
        <ellipse cx="110" cy="128" rx="5" ry="6" fill={INK} stroke="none" />
      </g>
    );
  }
  if (happy) {
    // Happy closed eyes (⌒ ⌒) + open smile.
    return (
      <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M68 108 Q 84 94 100 108" />
        <path d="M120 108 Q 136 94 152 108" />
        <path d="M94 122 Q 110 142 126 122" />
      </g>
    );
  }
  // Default open starry eyes + small open smile. The eyes live in their
  // own group so the CSS blink (a quick scaleY squash) only affects
  // them, not the smile.
  return (
    <g>
      <g className="mascot-eyes">
        <StarryEye cx={84} cy={106} />
        <StarryEye cx={136} cy={106} />
      </g>
      {/* Small open smile, filled warm red-orange with a tongue hint. */}
      <path d="M94 122 Q 110 141 126 122 Q 110 129 94 122 Z" fill="#E2572B" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="110" cy="130" rx="6" ry="3" fill="#FF8A5C" />
    </g>
  );
}

function Blush() {
  // Large warm blush ovals below the eyes, as in the sheet, each with
  // two tiny white shine dots.
  return (
    <g>
      <g fill={BLUSH} opacity="0.9">
        <ellipse cx="62" cy="126" rx="14" ry="8.5" />
        <ellipse cx="158" cy="126" rx="14" ry="8.5" />
      </g>
      <g fill="#FFFFFF" opacity="0.85">
        <circle cx="58" cy="123" r="1.5" />
        <circle cx="65" cy="127" r="1.2" />
        <circle cx="154" cy="123" r="1.5" />
        <circle cx="161" cy="127" r="1.2" />
      </g>
    </g>
  );
}

// Broad two-leaf sprout on top of the orange, as in the sheet: a short
// thick stem with two wide leaves spreading left and right, each with a
// lighter highlight. The "just picked, still growing" bit.
function Sprout() {
  return (
    <g strokeLinejoin="round">
      <path d="M110 44 Q 110 28 110 16" stroke="#4E9A5F" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M110 26 Q 86 2 74 14 Q 84 34 110 26" fill="#8CC96A" stroke="#4E9A5F" strokeWidth="2.5" />
      <path d="M110 24 Q 134 0 146 12 Q 136 32 110 24" fill="#8CC96A" stroke="#4E9A5F" strokeWidth="2.5" />
      <path d="M82 16 Q 92 10 102 16" stroke="#B5E39A" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.8" />
      <path d="M118 14 Q 128 8 138 14" stroke="#B5E39A" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.8" />
    </g>
  );
}

// Seasonal dress-up — INTEGRATED models, not stickers (reworked 2026-11-30
// after Wei's feedback that the old hats looked pasted on; designs locked
// to the approved three-view sheets, 2026-11-30).
// Each seasonal look is drawn as part of the character:
//   - The hat's body/cone is drawn BEHIND the head (before the body
//     circle), so the head's own outline overlaps the hat's base and the
//     hat grows out of the skull instead of floating on top of it.
//   - The brim is an annular band concentric with the head (same centre
//     110,118), so it hugs the skull's curve like a band wrapped around it.
//   - A soft shadow crescent on the forehead grounds the hat, and the
//     highlight follows the same top-left light as the body's.
//   - The sprout never shows through a hat (it is hidden, not covered) —
//     EXCEPT Christmas, where it peeks out from behind the hat at the
//     upper-left, exactly as in the approved sheet.
//   - The witch hat gets a lighter rim light so its dark edge still reads
//     on the dark Halloween background.
//   - Outfits (Christmas coat + scarf, Halloween cape, premium vest) are
//     drawn as part of the body: the back drape behind the body circle,
//     the front pieces after it, following the body's own curves.
// The sleeping variant keeps its nightcap in every season (no double hats);
// the outfit (coat/scarf/cape/vest) stays on while sleeping.
function SantaHatBack() {
  return (
    <g strokeLinejoin="round">
      {/* Tall dome flopping to the right — the tip + pom-pom hang in the air
          beside the head, clear of the brim, so the hat reads as a Santa
          hat instead of a beanie. */}
      <path d="M48 80 Q 54 28 102 8 Q 138 -2 162 14 Q 184 28 192 50 Q 198 62 196 72 Q 192 80 182 78 Q 172 76 168 64 Q 158 52 142 52 Q 118 56 96 64 Q 68 72 48 80 Z" fill="#C0392B" stroke={INK} strokeWidth="3" />
      {/* Highlight on the upper-left, same light as the body's. */}
      <path d="M58 50 Q 70 20 104 12" stroke="#E8735A" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.6" />
      {/* Soft shading on the floppy right side. */}
      <path d="M164 18 Q 186 30 190 54 Q 180 44 166 40 Z" fill="#9E2B20" opacity="0.45" />
      {/* Pom-pom dangling from the floppy tip — overlapping the tip. */}
      <circle cx="194" cy="82" r="11" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
      <circle cx="191" cy="79" r="3" fill="#FFFFFF" opacity="0.9" />
    </g>
  );
}

function SantaBrim() {
  return (
    <g strokeLinejoin="round">
      {/* Slim brim band concentric with the head (outer r=82, inner r=70). */}
      <path d="M30.8 96.8 A82 82 0 0 1 189.2 96.8 L177.6 99.9 A70 70 0 0 0 42.4 99.9 Z" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
      {/* Shadow the brim casts on the forehead. */}
      <path d="M45.2 94.4 A69 69 0 0 1 174.8 94.4 L168.3 96.8 A62 62 0 0 0 51.7 96.8 Z" fill={BODY_DARK} opacity="0.12" />
    </g>
  );
}

// Christmas: the sprout PEEKS OUT from behind the Santa hat at the
// upper-left, exactly as in the approved sheet — drawn BEFORE the hat so
// the dome covers the stem's base and only the broad leaves show. Same
// broad-leaf sprout style as the new base Sprout.
function ChristmasSprout() {
  return (
    <g strokeLinejoin="round">
      <path d="M62 44 Q 54 32 48 24" stroke="#4E9A5F" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M48 26 Q 26 6 16 18 Q 28 36 48 26" fill="#8CC96A" stroke="#4E9A5F" strokeWidth="2.5" />
      <path d="M50 24 Q 42 2 56 6 Q 60 20 50 24" fill="#8CC96A" stroke="#4E9A5F" strokeWidth="2.5" />
      <path d="M26 20 Q 34 14 44 18" stroke="#B5E39A" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.8" />
    </g>
  );
}

// Christmas coat: a red garment hugging the body's lower curve, with two
// gold buttons down the front — drawn after the body circle.
function ChristmasCoat() {
  return (
    <g strokeLinejoin="round">
      <path d="M50 166 Q 110 154 170 166 Q 160 186 148 190 Q 110 198 72 190 Q 60 186 50 166 Z" fill="#D9382C" stroke={INK} strokeWidth="3" />
      <circle cx="110" cy="178" r="2.5" fill="#FFC93C" stroke={INK} strokeWidth="1.5" />
      <circle cx="110" cy="190" r="2.5" fill="#FFC93C" stroke={INK} strokeWidth="1.5" />
    </g>
  );
}

// Christmas scarf: a red band around the neck with a hanging end on the
// front-right, over the coat.
function ChristmasScarf() {
  return (
    <g strokeLinejoin="round">
      <path d="M48 154 Q 110 144 172 154 L 168 168 Q 110 158 52 168 Z" fill="#E63946" stroke={INK} strokeWidth="2.5" />
      <path d="M126 160 L 150 160 L 154 196 Q 140 200 128 196 Z" fill="#E63946" stroke={INK} strokeWidth="2.5" />
      <path d="M132 168 L 134 190" stroke="#B02A20" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" />
    </g>
  );
}

function WitchHatBack() {
  return (
    // TILTED to one side (rotate -14° around the head's top): the brim
    // sits low on the left and high on the right, and the tall cone —
    // mirrored so the bent tip flops to the LEFT, as in the approved
    // Halloween v5 sheet — hangs down on the left. The broad cone fully
    // hides the sprout underneath it: no green peeking out, in any view.
    <g strokeLinejoin="round" transform="rotate(-14 110 60)">
      {/* Tall, NARROW cone with a bent tip drooping to the left — narrower
          than the brim so it reads as a distinct cone standing on the
          brim, not a continuation of it. Never a small hat perched on top. */}
      <path d="M156 84 Q 153 32 123 6 Q 103 -4 86 10 Q 68 22 58 44 Q 51 56 48 66 Q 47 76 54 76 Q 61 76 64 66 Q 67 54 76 52 Q 93 48 111 54 Q 131 62 156 84 Z" fill="#4A2C6B" stroke={INK} strokeWidth="3" />
      {/* Rim light on the upper-right edge — keeps the dark hat readable
          on the dark Halloween background. */}
      <path d="M146 38 Q 138 14 118 8" stroke="#8A6BBF" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.7" />
      {/* Soft shading on the bent tip. */}
      <path d="M92 12 Q 79 22 78 44 Q 85 34 92 32 Z" fill="#3A2155" opacity="0.6" />
      {/* Orange band following the cone's curve (not a straight strip),
          tucked just above the brim. */}
      <path d="M148 20 Q 114 8 82 20 L 83 30 Q 114 18 145 30 Z" fill="#F97316" stroke={INK} strokeWidth="2.5" />
      <rect x="106" y="14" width="12" height="11" rx="3" fill="#FFC93C" stroke={INK} strokeWidth="2.5" />
    </g>
  );
}

function WitchBrim() {
  return (
    // Same -14° tilt as the cone, so hat and brim stay one piece.
    <g strokeLinejoin="round" transform="rotate(-14 110 60)">
      {/* Slim brim, concentric with the head (outer r=80, inner r=68) —
          a band sitting low enough that the tall cone shows well above
          it. It clears the eyes and lashes. */}
      <path d="M30.3 111 A80 80 0 0 1 189.7 111 L177.7 112.1 A68 68 0 0 0 42.3 112.1 Z" fill="#4A2C6B" stroke={INK} strokeWidth="3" />
      {/* Rim light along the brim's upper-left outer edge. */}
      <path d="M30.3 111 A80 80 0 0 1 110 38" stroke="#8A6BBF" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.55" />
      {/* Shadow the brim casts on the forehead. */}
      <path d="M48.9 95.8 A65 65 0 0 1 171.1 95.8 L164.5 98.1 A58 58 0 0 0 55.5 98.1 Z" fill={BODY_DARK} opacity="0.12" />
    </g>
  );
}

// Halloween cape, approved v5 sheet: a black cape draped behind the body
// (back piece, drawn before the body circle) with a pointed collar at the
// neck (front piece, drawn after it). The cape stays on while sleeping.
function HalloweenCapeBack() {
  return (
    <g strokeLinejoin="round">
      <path d="M48 130 Q 32 170 26 206 Q 110 214 194 206 Q 188 170 172 130 Q 140 146 110 146 Q 80 146 48 130 Z" fill="#232030" stroke={INK} strokeWidth="3" />
      <path d="M58 150 Q 54 180 56 202" stroke="#3A3348" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" />
      <path d="M162 150 Q 166 180 164 202" stroke="#3A3348" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" />
    </g>
  );
}

function HalloweenCapeCollar() {
  return (
    <g strokeLinejoin="round">
      <path d="M50 156 Q 110 146 170 156 L 166 170 Q 110 160 54 170 Z" fill="#232030" stroke={INK} strokeWidth="2.5" />
      {/* Pointed collar flaps standing up at the neck, as in the sheet. */}
      <path d="M92 154 L 78 132 L 106 146 Z" fill="#232030" stroke={INK} strokeWidth="2.5" />
      <path d="M128 154 L 142 132 L 114 146 Z" fill="#232030" stroke={INK} strokeWidth="2.5" />
    </g>
  );
}

function SpringFestivalOutfit() {
  return (
    <g strokeLinejoin="round">
      <path d="M52 158 Q110 148 168 158 L154 192 Q110 200 66 192 Z" fill="#C92F3E" stroke={INK} strokeWidth="3" />
      <path d="M110 158 L110 193" stroke="#F3C24B" strokeWidth="3" />
      <circle cx="101" cy="169" r="3" fill="#F3C24B" stroke={INK} strokeWidth="1.5" />
      <circle cx="119" cy="181" r="3" fill="#F3C24B" stroke={INK} strokeWidth="1.5" />
    </g>
  );
}

function SpringFestivalHat() {
  return (
    <g strokeLinejoin="round">
      <path d="M58 76 Q74 28 110 22 Q146 28 162 76 Q110 62 58 76 Z" fill="#C92F3E" stroke={INK} strokeWidth="3" />
      <path d="M48 78 Q110 62 172 78 L168 92 Q110 77 52 92 Z" fill="#E9B83F" stroke={INK} strokeWidth="3" />
      <circle cx="110" cy="43" r="10" fill="#E9B83F" stroke={INK} strokeWidth="2.5" />
    </g>
  );
}

function LanternAccessory() {
  return (
    <g strokeLinejoin="round">
      <path d="M177 82 Q190 68 202 82" fill="none" stroke="#6D4C41" strokeWidth="3" />
      <path d="M178 84 Q190 76 202 84 L199 116 Q190 124 181 116 Z" fill="#F29B2E" stroke={INK} strokeWidth="3" />
      <path d="M181 91 Q190 96 199 91 M181 108 Q190 113 199 108" fill="none" stroke="#FFD45A" strokeWidth="2.5" />
      <path d="M190 124 L190 136 M184 136 L196 136" stroke="#C92F3E" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function DragonBoatAccessory() {
  return (
    <g strokeLinejoin="round">
      <path d="M62 68 Q110 52 158 68 L154 82 Q110 70 66 82 Z" fill="#3E8B62" stroke={INK} strokeWidth="3" />
      <path d="M76 80 Q110 70 144 80 L138 96 Q110 88 82 96 Z" fill="#7BBF70" stroke={INK} strokeWidth="2.5" />
      <path d="M174 156 Q190 146 207 158 Q190 171 174 162 Z" fill="#3E8B62" stroke={INK} strokeWidth="3" />
      <path d="M190 153 L202 148" stroke="#D4A53C" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function MidAutumnAccessory() {
  return (
    <g strokeLinejoin="round">
      <path d="M78 55 Q74 20 92 12 Q102 30 98 58" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
      <path d="M122 58 Q118 30 128 12 Q146 20 142 55" fill="#FFF8EC" stroke={INK} strokeWidth="3" />
      <path d="M76 54 Q86 42 99 54" fill="#FFB0B8" opacity="0.8" />
      <path d="M121 54 Q134 42 144 54" fill="#FFB0B8" opacity="0.8" />
      <circle cx="183" cy="155" r="17" fill="#E5A544" stroke={INK} strokeWidth="3" />
      <path d="M170 155 Q183 146 196 155 Q183 164 170 155 Z" fill="#F5CD72" />
    </g>
  );
}

// Premium: a black vest + white shirt collar + black bow tie + gold
// buttons, exactly as in the approved sheet — the collar triangles tuck
// under the chin and the tie sits on them, with the vest hugging the
// body's lower curve, so nothing floats. Sprout stays as usual.
function PremiumOutfit() {
  return (
    <g strokeLinejoin="round">
      {/* Black vest, hugging the body's lower curve. */}
      <path d="M54 158 Q 110 146 166 158 L 150 188 Q 110 197 70 188 Z" fill="#232733" stroke={INK} strokeWidth="3" />
      {/* White shirt V showing through the vest's neckline. */}
      <path d="M96 156 L 110 174 L 124 156 Z" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
      {/* Collar triangles flanking the tie. */}
      <path d="M100 146 L72 158 L100 166 Z" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
      <path d="M120 146 L148 158 L120 166 Z" fill="#FFF8EC" stroke={INK} strokeWidth="2.5" />
      {/* Bow tie, black: left wing catches the top-left light. */}
      <path d="M110 156 L88 146 L88 166 Z" fill="#1F1F1F" stroke={INK} strokeWidth="2.5" />
      <path d="M110 156 L132 146 L132 166 Z" fill="#141414" stroke={INK} strokeWidth="2.5" />
      <circle cx="110" cy="156" r="5.5" fill="#1F1F1F" stroke={INK} strokeWidth="2.5" />
      <circle cx="108" cy="154" r="1.6" fill="#FFF8EC" opacity="0.8" />
      {/* Three gold buttons down the front. */}
      <circle cx="110" cy="177" r="2.5" fill="#FFC93C" stroke={INK} strokeWidth="1.5" />
      <circle cx="110" cy="184" r="2.5" fill="#FFC93C" stroke={INK} strokeWidth="1.5" />
      <circle cx="110" cy="190" r="2.5" fill="#FFC93C" stroke={INK} strokeWidth="1.5" />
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
      {/* Short stub legs under the body (sheet front view): drawn before
          the body circle so their tops tuck behind it and only the stubs
          show below. Outlined capsules: a dark-brown under-stroke, then
          the body orange on top. */}
      <g strokeLinecap="round" fill="none">
        <path d="M86 184 L 86 206" stroke={OUTLINE} strokeWidth="24" />
        <path d="M86 184 L 86 206" stroke={BODY} strokeWidth="17" />
        <path d="M134 184 L 134 206" stroke={OUTLINE} strokeWidth="24" />
        <path d="M134 184 L 134 206" stroke={BODY} strokeWidth="17" />
      </g>
      {/* Right arm: pointing (pointing variant), waving (wave), raised
          (happy / celebrating), resting otherwise. Stubby filled
          capsules at the body's sides (sheet front view), same double-
          stroke outline technique as the legs; the hand is a round
          orange ball. Drawn before the body so the shoulder tucks
          behind it. */}
      {variant === "pointing" ? (
        <g className="mascot-point-arm">
          <path d="M162 126 L 190 122" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" fill="none" />
          <path d="M162 126 L 190 122" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
          <circle cx="194" cy="122" r="10" fill={BODY} stroke={OUTLINE} strokeWidth="3" />
          <path d="M206 116 l 8 0 M206 122 l 10 0 M206 128 l 8 0" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g className={variant === "wave" || variant === "celebrating" ? "mascot-wave-arm" : undefined}>
          {variant === "wave" || variant === "celebrating" ? (
            <>
              <path d="M160 122 Q 182 112 186 88" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" fill="none" />
              <path d="M160 122 Q 182 112 186 88" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
              <circle cx="188" cy="80" r="11" fill={BODY} stroke={OUTLINE} strokeWidth="3" />
            </>
          ) : (
            <>
              <path d="M164 130 Q 182 142 182 162" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" fill="none" />
              <path d="M164 130 Q 182 142 182 162" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
            </>
          )}
        </g>
      )}
      {/* Left arm: hand on chin (thinking), resting otherwise. */}
      {variant === "thinking" ? (
        <g>
          <path d="M62 128 Q 42 122 52 100" stroke={OUTLINE} strokeWidth="17" strokeLinecap="round" fill="none" />
          <path d="M62 128 Q 42 122 52 100" stroke={BODY} strokeWidth="11" strokeLinecap="round" fill="none" />
          <circle cx="54" cy="96" r="10" fill={BODY} stroke={OUTLINE} strokeWidth="3" />
        </g>
      ) : (
        <g strokeLinecap="round" fill="none">
          <path d="M56 130 Q 38 142 38 162" stroke={OUTLINE} strokeWidth="17" />
          <path d="M56 130 Q 38 142 38 162" stroke={BODY} strokeWidth="11" />
        </g>
      )}
      {/* Seasonal headwear + back pieces, integrated: the hat's body is
          drawn behind the head so it grows out of the skull; the brim
          (below) hugs the head's curve. Sleeping keeps its nightcap
          instead (no double hats); the outfit back pieces stay on. */}
      {season === "halloween" ? <HalloweenCapeBack /> : null}
      {!sleeping && season === "spring-festival" ? <SpringFestivalHat /> : null}
      {!sleeping && season === "christmas" ? <ChristmasSprout /> : null}
      {!sleeping && season === "christmas" ? <SantaHatBack /> : null}
      {!sleeping && season === "halloween" ? <WitchHatBack /> : null}
      {/* Body: a round little orange (sheet front view). Warm dark-brown
          outline; a soft top-left light (gloss spots) and a darker
          orange shaded band along the bottom, both clipped to the body
          circle so they never spill past the outline. */}
      <defs>
        <clipPath id="aju-body">
          <circle cx="110" cy="118" r="78" />
        </clipPath>
      </defs>
      <circle cx="110" cy="118" r="78" fill={BODY} stroke={OUTLINE} strokeWidth="5" />
      <g clipPath="url(#aju-body)">
        <path d="M40 160 Q 110 196 180 160 L 180 200 L 40 200 Z" fill="#E8730C" opacity="0.45" />
        <path d="M52 96 Q 66 44 110 40 Q 154 44 168 96 Q 140 66 110 66 Q 80 66 52 96" fill={BODY_LIGHT} opacity="0.7" />
      </g>
      {/* Gloss highlights, upper-left — same light as the sheet. */}
      <g fill="#FFFFFF">
        <ellipse cx="74" cy="66" rx="11" ry="6" transform="rotate(-28 74 66)" opacity="0.55" />
        <circle cx="60" cy="86" r="4" opacity="0.4" />
      </g>
      {/* Brim bands (after the body circle so they sit on the head, hugging
          its curve) and the seasonal outfits. The base sprout shows only
          when no hat covers it — Christmas has its own peeking sprout
          (back slot), Halloween hides it completely. */}
      {!sleeping && season === "christmas" ? <SantaBrim /> : null}
      {!sleeping && season === "halloween" ? <WitchBrim /> : null}
      {!sleeping && season === "spring-festival" ? <SpringFestivalOutfit /> : null}
      {!sleeping && season === "lantern" ? <LanternAccessory /> : null}
      {!sleeping && season === "dragon-boat" ? <DragonBoatAccessory /> : null}
      {!sleeping && season === "mid-autumn" ? <MidAutumnAccessory /> : null}
      {season === "halloween" ? <HalloweenCapeCollar /> : null}
      {season === "christmas" ? <ChristmasCoat /> : null}
      {season === "christmas" ? <ChristmasScarf /> : null}
      {!sleeping && season !== "halloween" && season !== "christmas" && season !== "spring-festival" && season !== "dragon-boat" && season !== "mid-autumn" ? <Sprout /> : null}
      {season === "premium" ? <PremiumOutfit /> : null}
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
        <g strokeLinecap="round" fill="none">
          <path d="M60 122 Q 38 112 36 90" stroke={OUTLINE} strokeWidth="17" />
          <path d="M60 122 Q 38 112 36 90" stroke={BODY} strokeWidth="11" />
          <circle cx="36" cy="84" r="10" fill={BODY} stroke={OUTLINE} strokeWidth="3" />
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
