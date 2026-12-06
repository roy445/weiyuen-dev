import type { Config } from "tailwindcss";

/* Tailwind 3.4.6 config — redesign v2 (2026-12-06): dark premium base.
   Elevated recolor v6 (2026-12-06): deeper near-black #0A0A0C, warm
   off-white #F2EFE9, muted amber-gold #D9A441 accent (used sparingly).
   Colors resolve through the CSS variables in src/app/globals.css (the
   single dark premium design — the theme system was removed 2026-12-06,
   so there is no `data-theme` attribute anymore). The `v`
   helper is unchanged; `--on-accent` / `--on-honey` give dark text on the
   amber accent/honey backgrounds (contrast-safe buttons).

   Class-name note (verified 2026-12-06 with a Tailwind test build):
   camelCase keys generate camelCase classes ONLY (accentSoft ->
   bg-accentSoft, never bg-accent-soft). The nested { DEFAULT, soft, hover }
   form generates the kebab classes the components actually use
   (bg-accent-soft, bg-accent-hover). Both forms are defined so every
   existing class keeps working. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: v("paper"), surface: v("surface"), card: v("card"),
        ink: v("ink"), muted: v("muted"),
        accent: { DEFAULT: v("accent"), hover: v("accent-hover"), soft: v("accent-soft") },
        accentHover: v("accent-hover"), accentSoft: v("accent-soft"),
        onAccent: v("on-accent"),
        honey: { DEFAULT: v("honey"), hover: v("honey-hover") },
        honeyHover: v("honey-hover"), onHoney: v("on-honey"),
        line: v("line"),
        warn: { soft: v("warn-soft"), DEFAULT: v("warn") },
        danger: { soft: v("danger-soft"), DEFAULT: v("danger") },
        ok: { soft: v("ok-soft"), DEFAULT: v("ok") },
        sunny: { soft: v("sunny-soft"), DEFAULT: v("sunny") },
        butter: { soft: v("butter-soft"), DEFAULT: v("butter") },
        mint: { soft: v("mint-soft"), DEFAULT: v("mint") },
        tang: { soft: v("tang-soft"), DEFAULT: v("tang") },
      },
      fontFamily: {
        display: ["Archivo", "Noto Sans TC", "system-ui", "sans-serif"],
        sans: ["Inter", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        hand: ["Caveat", "Noto Sans TC", "cursive"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
        mono2: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      maxWidth: { site: "72rem" },
      borderRadius: {
        btn: "var(--radius-btn)",
        card: "var(--radius-card)",
        input: "var(--radius-input)",
      },
      boxShadow: {
        soft: "0 8px 30px rgba(0, 0, 0, 0.45)",
        warm: "0 20px 38px -18px rgb(217 164 65 / 0.30)",
      },
    },
  },
  plugins: [],
};
export default config;
