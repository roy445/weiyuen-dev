import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";
export const metadata: Metadata = { title: "En.DEV — Student Independent Developer", description: "Building Ideas Into Real Products.", icons: { icon: "/favicon.svg?v=2", apple: "/apple-touch-icon.png" }, manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "En.DEV", statusBarStyle: "black-translucent" } };
export const viewport: Viewport = { themeColor: "#0A0A0C", colorScheme: "dark" };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The <html lang> must match the rendered locale: /en pages are lang="en".
  // The middleware exposes the pathname via the x-pathname request header.
  const pathname = headers().get("x-pathname") ?? "";
  const lang = pathname.startsWith("/en") ? "en" : "zh-TW";
  // No theme system (removed 2026-12-06, redesign v3): the site renders
  // the single dark premium design always — no data-theme attribute.
  return (
    <html lang={lang}>
      <head>
        {/* Dark premium fonts (Google Fonts, display=swap, system
            fallbacks in tailwind.config.ts if the CDN is unreachable):
            Archivo 800–900 (extra-bold grotesque display, Latin) +
            Noto Sans TC 900 (heavy CJK headings), Inter (body),
            JetBrains Mono (admin error codes only — never main type),
            Caveat 600–700 (handwritten hero quote + wordmark). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&family=Inter:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;700;900&family=JetBrains+Mono:wght@400;500&family=Caveat:wght@600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body><PwaRegister />{children}</body>
    </html>
  );
}
