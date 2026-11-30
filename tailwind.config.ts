import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // Cute illustration style (Wei's 2026-11-29 override of the earlier black theme):
        // warm cream background, warm brown-gray text, yellow-orange primary.
        // Yellow-orange only: no purple gradients, no heavy glassmorphism, no glow, no dark theme.
        ink: "#3D2C1E", // warm dark brown primary text
        muted: "#8A7A68", // warm gray-brown secondary text
        accent: "#EA7A28", // deep orange (links / small text)
        accentHover: "#D96A12",
        honey: "#FF9F1C", // primary yellow-orange (buttons)
        honeyHover: "#FFB020",
        line: "#F3DFC0", // warm tan border
        paper: "#FFF8EC", // warm cream page background
        surface: "#FFF1D6", // slightly deeper cream section background
        card: "#FFFDF8", // near-white warm card
        sunny: { soft: "#FFF3C4", DEFAULT: "#FFC93C" }, // pastel yellow
        butter: { soft: "#FFF0C2", DEFAULT: "#FFB020" }, // pastel amber
        mint: { soft: "#E2F4E9", DEFAULT: "#8CC9A8" }, // tiny secondary only
        tang: { soft: "#FFE4D6", DEFAULT: "#F97316" }, // soft orange tint
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "sans-serif"],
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
