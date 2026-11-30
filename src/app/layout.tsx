import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";
export const metadata: Metadata = { title: "WEIYUEN.DEV — Student Independent Developer", description: "Building Ideas Into Real Products.", icons: { icon: "/favicon.svg" } };
export const viewport: Viewport = { themeColor: "#FFF8EC", colorScheme: "light" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The <html lang> must match the rendered locale: /en pages are lang="en".
  // The middleware exposes the pathname via the x-pathname request header.
  const pathname = headers().get("x-pathname") ?? "";
  const lang = pathname.startsWith("/en") ? "en" : "zh-TW";
  return (<html lang={lang}><body>{children}</body></html>);
}
