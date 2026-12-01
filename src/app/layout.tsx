import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { getEffectiveTheme } from "@/lib/public-data";
export const metadata: Metadata = { title: "WEIYUEN.DEV — Student Independent Developer", description: "Building Ideas Into Real Products.", icons: { icon: "/favicon.svg" } };
export const viewport: Viewport = { themeColor: "#FFF8EC", colorScheme: "light" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The <html lang> must match the rendered locale: /en pages are lang="en".
  // The middleware exposes the pathname via the x-pathname request header.
  const pathname = headers().get("x-pathname") ?? "";
  const lang = pathname.startsWith("/en") ? "en" : "zh-TW";
  // data-theme drives the whole palette (see globals.css). Resolved server-side
  // (manual override > schedule > festive defaults > cute); a missing DB
  // falls back to "cute", never blocks rendering.
  const { theme } = await getEffectiveTheme();
  return (
    <html lang={lang} data-theme={theme}>
      <head>
        {/* Cute + professional fonts (Google Fonts, display=swap, system
            fallbacks in tailwind.config.ts if the CDN is unreachable):
            Fredoka (rounded display, Latin + CJK via Noto Sans TC),
            Nunito (friendly rounded body), JetBrains Mono (code). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700;800&family=Noto+Sans+TC:wght@400;500;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
