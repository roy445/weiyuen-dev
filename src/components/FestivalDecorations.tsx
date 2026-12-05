// Festival decorations (Christmas / Halloween) — visual only, no copy.
// Rendered from the locale layout on public pages only (the admin UI never
// sees it), driven by the same resolved theme the layout already has.
// All decorative: pointer-events-none, aria-hidden, fixed inside a clipped
// container (html/body already use overflow-x: clip, so nothing here can
// widen the page or scroll sideways). CSS/SVG only, no new images, no new
// dependencies; animations use transform/opacity only. The whole layer is
// hidden under prefers-reduced-motion (see globals.css).
// No text of any kind is rendered here, so the English site stays 100%
// English. The mascot is untouched — the seasonal mascot keeps its approved look.
import type { ThemeId } from "@/lib/theme";

// Deterministic snowflake field (seeded, so server and client render the
// same flakes — no Math.random() at render time).
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SNOWFLAKES = (() => {
  const rand = mulberry32(20261201);
  return Array.from({ length: 22 }, () => ({
    left: Math.round(rand() * 96 + 2),
    size: Math.round(10 + rand() * 12),
    fall: Math.round(9 + rand() * 9),
    delay: Math.round(rand() * 12 * 10) / 10,
    sway: Math.round((2.4 + rand() * 2.4) * 10) / 10,
  }));
})();

// Jack-o'-lantern: orange body with ridges, triangle eyes, jagged mouth.
function Pumpkin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden="true" focusable="false">
      <path d="M58 8 Q 54 2 62 2 Q 66 8 60 14 Z" fill="#2E7D32" />
      <ellipse cx="60" cy="58" rx="52" ry="38" fill="#E86A17" />
      <path d="M38 24 Q 34 58 38 92 M60 20 Q 58 58 60 96 M82 24 Q 86 58 82 92" fill="none" stroke="#C85A10" strokeWidth="3" />
      <polygon points="42,46 54,46 48,58" fill="#3D2C1E" />
      <polygon points="66,46 78,46 72,58" fill="#3D2C1E" />
      <path d="M36 70 L 46 78 L 54 70 L 64 78 L 72 70 L 82 78 L 84 70 L 78 84 L 42 84 Z" fill="#3D2C1E" />
    </svg>
  );
}

// Flying bat silhouette (dark purple, wings flap via .fest-bat-flap).
function Bat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 28" className={className} aria-hidden="true" focusable="false">
      <path
        d="M32 14 L 26 4 L 20 10 L 12 2 L 10 12 L 2 8 L 6 20 L 16 18 L 24 24 L 28 20 L 32 24 L 36 20 L 40 24 L 48 18 L 58 20 L 62 8 L 54 12 L 52 2 L 44 10 L 38 4 Z"
        fill="#2B2440"
      />
    </svg>
  );
}

// Corner cobweb: white fan lines, low opacity.
function Cobweb({ className, flip }: { className?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.55">
        <path d="M0 0 L 100 0 M0 0 L 0 100 M0 0 L 70 70 M0 0 L 100 34 M0 0 L 34 100" />
        <path d="M18 6 Q 30 20 12 30 M30 4 Q 48 22 26 44 M44 8 Q 62 30 44 58 M10 40 Q 26 52 40 66 M8 60 Q 24 70 44 84" />
      </g>
    </svg>
  );
}

function ChristmasDecor() {
  return (
    <>
      {/* Falling snow over the whole page. */}
      {SNOWFLAKES.map((f, i) => (
        <span
          key={i}
          className="fest-snow"
          style={{ left: `${f.left}%`, animationDuration: `${f.fall}s`, animationDelay: `${f.delay}s` }}
        >
          <span className="fest-snow-sway" style={{ fontSize: f.size, animationDuration: `${f.sway}s` }}>
            ❄
          </span>
        </span>
      ))}
      {/* The big Christmas trees were removed 2026-12-05 at Wei's request
          ("大聖誕樹拿掉"); snow and the top string lights stay. The trees
          were absolutely positioned at the page bottom, so removing them
          leaves no layout hole. */}
    </>
  );
}

function ChristmasLights() {
  const bulbs = [
    { x: 60, y: 26, c: "#C0392B" },
    { x: 180, y: 40, c: "#D4AF37" },
    { x: 300, y: 26, c: "#1E7A4C" },
    { x: 420, y: 40, c: "#C0392B" },
    { x: 540, y: 26, c: "#D4AF37" },
    { x: 660, y: 40, c: "#1E7A4C" },
    { x: 780, y: 26, c: "#C0392B" },
    { x: 900, y: 40, c: "#D4AF37" },
    { x: 1020, y: 26, c: "#1E7A4C" },
    { x: 1140, y: 40, c: "#C0392B" },
    { x: 1260, y: 26, c: "#D4AF37" },
    { x: 1380, y: 40, c: "#1E7A4C" },
  ];
  return (
    // String lights + garland swag across the top edge. z-[41] sits above
    // the sticky nav (z-40) and below the pet widget (z-50); the shallow
    // swag keeps bulbs clear of nav links.
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[41] overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 1440 56" preserveAspectRatio="none" className="h-12 w-full sm:h-14">
        <path d="M0 2 Q 180 44 360 2 T 720 2 T 1080 2 T 1440 2" fill="none" stroke="#1E7A4C" strokeWidth="5" />
        {bulbs.map((b, i) => (
          <g key={i} className="fest-twinkle" style={{ animationDelay: `${(i % 4) * 0.4}s` }}>
            <circle cx={b.x} cy={b.y} r="10" fill={b.c} opacity="0.25" />
            <circle cx={b.x} cy={b.y} r="5" fill={b.c} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function HalloweenDecor() {
  const bats = [
    { top: "12%", duration: 26, delay: 0 },
    { top: "20%", duration: 34, delay: 9 },
    { top: "8%", duration: 30, delay: 18 },
  ];
  return (
    <>
      {/* Pale moon, top-right (under the nav on scroll, above content). */}
      <div className="absolute right-6 top-20 h-16 w-16 rounded-full bg-[#FFE9A8] opacity-90 sm:right-10 sm:top-24 sm:h-20 sm:w-20">
        <span className="absolute left-3 top-4 h-3 w-3 rounded-full bg-[#F0D48A]" />
        <span className="absolute bottom-4 right-4 h-4 w-4 rounded-full bg-[#F0D48A]" />
      </div>
      {/* Cobwebs in the top corners. */}
      <Cobweb className="absolute left-0 top-0 h-24 w-24 opacity-70" />
      <Cobweb className="absolute right-0 top-0 h-24 w-24 opacity-70" flip />
      {/* Bats crossing the top of the page. */}
      {bats.map((b, i) => (
        <span
          key={i}
          className="fest-bat"
          style={{ right: "-8vw", top: b.top, animationDuration: `${b.duration}s`, animationDelay: `${b.delay}s` }}
        >
          <Bat className="fest-bat-flap h-7 w-16" />
        </span>
      ))}
      {/* Pumpkins, bottom corners (desktop only, clear of the pet widget). */}
      <div className="absolute bottom-0 left-0 hidden md:block">
        <Pumpkin className="h-24 w-28 lg:h-28 lg:w-32" />
      </div>
      <div className="absolute bottom-0 right-40 hidden xl:block">
        <Pumpkin className="h-16 w-20" />
      </div>
    </>
  );
}

export default function FestivalDecorations({ theme }: { theme: ThemeId }) {
  if (theme !== "christmas" && theme !== "halloween") return null;
  return (
    <>
      {/* Main layer: under the sticky nav (z-40) and the pet (z-50). */}
      <div className="fest-decorations pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
        {theme === "christmas" ? <ChristmasDecor /> : <HalloweenDecor />}
      </div>
      {theme === "christmas" ? <ChristmasLights /> : null}
    </>
  );
}
