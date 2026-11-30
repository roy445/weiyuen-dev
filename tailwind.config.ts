import type { Config } from "tailwindcss";

// Colors resolve through CSS variables (see src/app/globals.css: :root and
// [data-theme="..."]) so the admin theme switcher recolors the whole site
// without touching any component. Variables hold "R G B" triplets so
// Tailwind opacity modifiers (bg-paper/95, hover:border-accent/40) keep
// working via rgb(var(--x) / <alpha-value>).
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Cute illustration style (Wei's 2026-11-29 override of the earlier black theme):
        // warm cream background, warm brown-gray text, yellow-orange primary.
        // Yellow-orange only: no purple gradients, no heavy glassmorphism, no glow, no dark theme.
        ink: v("ink"), // warm dark brown primary text
        muted: v("muted"), // warm gray-brown secondary text
        accent: v("accent"), // deep orange (links / small text)
        accentHover: v("accent-hover"),
        honey: v("honey"), // primary yellow-orange (buttons)
        honeyHover: v("honey-hover"),
        line: v("line"), // warm tan border
        paper: v("paper"), // warm cream page background
        surface: v("surface"), // slightly deeper cream section background
        card: v("card"), // near-white warm card
        sunny: { soft: v("sunny-soft"), DEFAULT: v("sunny") }, // pastel yellow
        butter: { soft: v("butter-soft"), DEFAULT: v("butter") }, // pastel amber
        mint: { soft: v("mint-soft"), DEFAULT: v("mint") }, // tiny secondary only
        tang: { soft: v("tang-soft"), DEFAULT: v("tang") }, // soft orange tint
      },
      fontFamily: {
        // Cute + professional: rounded display headings (Baloo 2 for Latin,
        // Zen Maru Gothic for CJK), friendly rounded body (Nunito) — all
        // with system fallbacks if Google Fonts is unreachable.
        sans: ["Nunito", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Baloo 2", "Zen Maru Gothic", "Nunito", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "sans-serif"],
      },
      maxWidth: { site: "72rem" },
      borderRadius: {
        "4xl": "2rem",
        // Hand-drawn / sticker-style irregular corners (illustration frames).
        doodle: "255px 15px 225px 15px / 15px 225px 15px 255px",
        doodle2: "15px 225px 15px 255px / 225px 15px 255px 15px",
      },
      boxShadow: {
        soft: "0 8px 30px rgba(61, 44, 30, 0.08)",
        pop: "0 12px 36px rgba(249, 115, 22, 0.20)",
        sticker: "5px 5px 0 rgba(61, 44, 30, 0.10)",
        stickerHard: "6px 6px 0 #FFE08A",
      },
    },
  },
  plugins: [],
};
export default config;
