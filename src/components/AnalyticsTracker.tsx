"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
// First-party, cookie-less-ish page-view beacon. Anonymous id kept in sessionStorage only
// (cleared when the tab closes). No fingerprinting, no third-party tracker.
export default function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    try {
      let anon = sessionStorage.getItem("wy_anon");
      if (!anon) { anon = crypto.randomUUID(); sessionStorage.setItem("wy_anon", anon); }
      fetch("/api/analytics/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: pathname, anonId: anon, deviceType: window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop", referrerType: document.referrer ? new URL(document.referrer).hostname : "direct" }), keepalive: true }).catch(() => {});
    } catch { /* analytics must never break the page */ }
  }, [pathname]);
  return null;
}
