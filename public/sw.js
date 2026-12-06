// Service worker (redesign v9, Part 2 — PWA). Hand-written, no dependency:
// Next.js 14 ships no official PWA plugin, and next-pwa is unmaintained
// for the App Router; a ~90-line worker gives exact control over what
// may and may not be cached, which is what this site needs (see below).
//
// Caching rules — the safety-critical part:
//   * NEVER cached, never intercepted: /api/* (contact/order/login APIs),
//     /admin/*, /login (the internal rewrite target of the hidden login
//     URL, redesign v7) and every non-GET request. Those requests pass
//     straight through to the network; the worker never sees their
//     responses, so no API response, admin page or session state can ever
//     be served stale. The hidden login URL itself is a single unknown
//     segment, so it is protected the same way navigations are: see below.
//   * Navigations (page loads): network-first, NEVER cached. When online
//     the browser always gets the live page (live admin/session state
//     included); only when the network fails does the worker answer with
//     the precached offline page — the same generic page for every URL,
//     so it leaks nothing about any path.
//   * Static assets only, same-origin only: /_next/static/* plus
//     same-origin images/fonts/styles/scripts, stale-while-revalidate.
//     Cross-origin requests (e.g. Google Fonts) are NOT cached: the
//     site's CSP (connect-src 'self') would block a worker fetch to them
//     anyway, and the document already loads them with its own fallbacks.
//   * /_next/image (dynamic optimizer output) is passed through, not
//     cached: its URLs are query-dependent and unbounded.
//
// Scope: the file lives at public/sw.js, so it is served at /sw.js and
// registers with scope "/" — the whole site. No Service-Worker-Allowed
// header is needed.
"use strict";

/** Cache version — bump when the offline page or the worker changes. */
const CACHE_VERSION = "en-dev-pwa-v1";
const STATIC_CACHE = `en-dev-static-${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";

/**
 * True when a same-origin pathname must pass through the worker
 * untouched — never cached, never answered from cache. Pure function
 * (also unit-tested from scripts/pwa.test.ts via a vm harness).
 */
function isPassThroughPath(pathname) {
  return (
    pathname === "/api" ||
    pathname.startsWith("/api/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/login" ||
    pathname.startsWith("/_next/image") ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt"
  );
}

/**
 * True when a same-origin GET is a cacheable static asset.
 * Pure function (also unit-tested from scripts/pwa.test.ts).
 */
function isCacheableStatic(pathname) {
  if (pathname.startsWith("/_next/static/")) return true;
  return /\.(?:png|jpe?g|webp|avif|svg|gif|ico|css|js|woff2?|ttf|otf)$/i.test(pathname);
}

self.addEventListener("install", (event) => {
  // Precache only the offline page — nothing else is precached, so an
  // install can never serve a stale copy of any real page.
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // never touch writes
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // same-origin only
  if (isPassThroughPath(url.pathname)) return; // API / admin / login / dynamic

  // Navigations: network-first, never cached; offline -> generic page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL, { cacheName: STATIC_CACHE }),
      ),
    );
    return;
  }

  // Static assets: stale-while-revalidate (fast repeat loads, fresh
  // bytes on the next visit). Only cache successful same-origin replies.
  if (isCacheableStatic(url.pathname)) {
    event.respondWith(
      caches.match(request, { cacheName: STATIC_CACHE }).then((cached) => {
        const network = fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        });
        return cached || network;
      }),
    );
    return;
  }

  // Everything else (e.g. the manifest, locale HTML fetched as a
  // subresource): straight to the network, no caching.
});
