// Registers the PWA service worker (redesign v9, Part 2).
// Client component, rendered once from the root layout.
//
// Production only: in `next dev` a registered worker would serve stale
// static assets while Wei iterates, so registration is skipped there.
// The worker itself (public/sw.js) never caches /api/*, /admin/* or
// /login, and serves navigations network-first — see its header comment.
"use client";

import { useEffect } from "react";

export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration is best-effort: the site works fully without it.
      // Silent on purpose — no console noise for visitors.
    });
  }, []);
  return null;
}
