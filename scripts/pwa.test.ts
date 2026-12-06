// PWA checks (redesign v9, Part 2): manifest, icons, service worker
// caching rules, registration wiring and middleware exclusions.
//
// Run: npx tsx scripts/pwa.test.ts  (no DB, no network needed)
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, extra?: string) {
  if (ok) {
    passed++;
  } else {
    failed++;
    console.log(`FAIL: ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

const ROOT = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

/** PNG dimensions from the IHDR chunk (no image dependency). */
function pngSize(p: string): { w: number; h: number } | null {
  const b = readFileSync(join(ROOT, p));
  if (b.length < 29) return null;
  if (b[0] !== 0x89 || b[1] !== 0x50 || b[2] !== 0x4e || b[3] !== 0x47) return null;
  if (b.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

// ---------------------------------------------------------------- manifest
const manifestRaw = read("public/manifest.webmanifest");
let manifest: any = null;
try {
  manifest = JSON.parse(manifestRaw);
} catch {
  check("manifest parses as JSON", false);
}
check("manifest parses as JSON", manifest !== null);
if (manifest) {
  check("manifest name is En.DEV", manifest.name === "En.DEV");
  check("manifest short_name is En.DEV", manifest.short_name === "En.DEV");
  check("manifest start_url is /", manifest.start_url === "/");
  check("manifest scope is /", manifest.scope === "/");
  check("manifest display is standalone", manifest.display === "standalone");
  check("manifest theme_color is #0A0A0C", manifest.theme_color === "#0A0A0C");
  check("manifest background_color is #0A0A0C", manifest.background_color === "#0A0A0C");
  check(
    "manifest description uses real site copy, no invented claims",
    typeof manifest.description === "string" &&
      manifest.description.includes("Building Ideas Into Real Products") &&
      manifest.description.includes("student independent developer"),
  );
  const icons = manifest.icons ?? [];
  const find = (sizes: string, purpose: string) =>
    icons.find((i: any) => i.sizes === sizes && i.purpose === purpose);
  check("manifest has a 192 any-purpose icon", !!find("192x192", "any"));
  check("manifest has a 512 any-purpose icon", !!find("512x512", "any"));
  check("manifest has a 512 maskable icon", !!find("512x512", "maskable"));
  for (const icon of icons) {
    const rel = String(icon.src).replace(/^\//, "");
    check(`manifest icon ${icon.src} exists in public/`, existsSync(join(ROOT, "public", rel)));
    const size = pngSize(join("public", rel));
    const [w, h] = String(icon.sizes).split("x").map(Number);
    check(
      `manifest icon ${icon.src} is a ${w}x${h} PNG`,
      size !== null && size.w === w && size.h === h,
      size ? `${size.w}x${size.h}` : "not a PNG",
    );
    check(`manifest icon ${icon.src} is type image/png`, icon.type === "image/png");
  }
  // The maskable icon must differ from the plain 512 icon: it is the same
  // mark rendered smaller (410px) on the 512 canvas for the safe zone.
  const plain = readFileSync(join(ROOT, "public/icon-512.png"));
  const maskable = readFileSync(join(ROOT, "public/icon-maskable-512.png"));
  check("maskable icon differs from the plain 512 icon (safe-zone padding)", !plain.equals(maskable));
}

// ------------------------------------------------- no admin leaks, anywhere
const FORBIDDEN = ["admin", "ADMIN", "login", "Login", "後台", "TOTP", "totp"];
for (const p of ["public/manifest.webmanifest", "public/offline.html", "public/sw.js"]) {
  const src = read(p);
  for (const word of FORBIDDEN) {
    // sw.js legitimately mentions "/admin" and "/login" as pass-through
    // paths; the check below covers the exact strings, so skip the
    // path-like words here and assert them separately (they must appear
    // only as pass-through entries, never as copy or a link).
    if (p === "public/sw.js" && (word === "admin" || word === "login")) continue;
    check(`${p} contains no ${JSON.stringify(word)}`, !src.includes(word));
  }
}
const swSrc = read("public/sw.js");
check("sw.js passes /api through", swSrc.includes('pathname.startsWith("/api/")'));
check("sw.js passes /admin through", swSrc.includes('pathname.startsWith("/admin/")'));
check("sw.js passes /login through", swSrc.includes('pathname === "/login"'));
check("sw.js never mentions ADMIN_LOGIN_PATH", !swSrc.includes("ADMIN_LOGIN_PATH"));

// ------------------------------------------------------- service worker rules
// Load sw.js in a vm with stubbed worker globals and exercise its pure
// routing predicates directly (not just string matching).
const listeners: Record<string, Function> = {};
const vmGlobal: any = {
  console,
  URL,
  caches: {
    open: async () => ({ add: async () => {}, match: async () => null, put: async () => {} }),
    match: async () => null,
    keys: async () => [],
    delete: async () => true,
  },
  fetch: async () => ({ ok: true, clone: () => ({}) }),
};
vmGlobal.self = {
  location: { origin: "https://example.com" },
  addEventListener: (type: string, fn: Function) => {
    listeners[type] = fn;
  },
  skipWaiting: () => {},
  clients: { claim: () => {} },
};
runInNewContext(swSrc, vmGlobal);
const isPass = vmGlobal.isPassThroughPath as (p: string) => boolean;
const isStatic = vmGlobal.isCacheableStatic as (p: string) => boolean;
check("sw.js loaded in vm and exposes routing predicates", typeof isPass === "function" && typeof isStatic === "function");

const PASS_THROUGH = [
  "/api/contact",
  "/api/admin/projects",
  "/api/order/abc",
  "/admin",
  "/admin/projects",
  "/login",
  "/_next/image?url=%2Ficon-192.png&w=256&q=75",
  "/sitemap.xml",
  "/robots.txt",
];
for (const p of PASS_THROUGH) {
  const path = p.split("?")[0];
  check(`sw.js passes through ${p}`, isPass(path));
}
const NOT_PASS_THROUGH = ["/", "/zh-TW", "/en/projects", "/manifest.webmanifest", "/offline.html", "/icon-192.png", "/_next/static/chunks/app.js"];
for (const p of NOT_PASS_THROUGH) {
  check(`sw.js does not pass through ${p}`, !isPass(p));
}
for (const p of ["/_next/static/chunks/app.js", "/icon-192.png", "/studynova-cover.jpg", "/favicon.svg"]) {
  check(`sw.js caches static asset ${p}`, isStatic(p));
}
check("sw.js does not SWR-cache /offline.html (it is precached instead)", !isStatic("/offline.html"));
for (const p of ["/manifest.webmanifest", "/zh-TW", "/en/contact", "/api/contact"]) {
  check(`sw.js does not cache ${p}`, !isStatic(p));
}

// Fetch-handler behaviour: pass-through requests must never get a
// respondWith (the browser handles them normally); navigations and
// static assets must.
function fakeFetchEvent(url: string, mode: string) {
  let responded = false;
  let result: Promise<unknown> | null = null;
  return {
    event: {
      request: { method: "GET", url: `https://example.com${url}`, mode },
      respondWith(p: Promise<unknown>) {
        responded = true;
        result = p;
      },
    },
    get responded() {
      return responded;
    },
    get result() {
      return result;
    },
  };
}
const fetchHandler = listeners["fetch"];
check("sw.js registers a fetch handler", typeof fetchHandler === "function");
if (typeof fetchHandler === "function") {
  for (const url of ["/api/contact", "/api/admin/projects", "/admin/projects", "/login"]) {
    const f = fakeFetchEvent(url, "navigate");
    fetchHandler(f.event);
    check(`fetch handler leaves ${url} alone (no respondWith)`, !f.responded);
  }
  const nav = fakeFetchEvent("/zh-TW", "navigate");
  fetchHandler(nav.event);
  check("fetch handler answers navigations (offline fallback path)", nav.responded);
  const asset = fakeFetchEvent("/icon-192.png", "no-cors");
  fetchHandler(asset.event);
  check("fetch handler answers static assets", asset.responded);
  const post = {
    request: { method: "POST", url: "https://example.com/api/contact", mode: "cors" },
    respondWith() {
      throw new Error("should not be called");
    },
  };
  let threw = false;
  try {
    fetchHandler(post);
  } catch {
    threw = true;
  }
  check("fetch handler ignores POST requests", !threw);
}

check("sw.js has install -> precache offline page", swSrc.includes("cache.add(OFFLINE_URL)"));
check("sw.js has skipWaiting + clients.claim", swSrc.includes("skipWaiting") && swSrc.includes("clients.claim"));
check("sw.js navigations are network-first with offline fallback", swSrc.includes('request.mode === "navigate"') && swSrc.includes("caches.match(OFFLINE_URL"));
check("sw.js never fetches cross-origin", swSrc.includes("url.origin !== self.location.origin"));

// ------------------------------------------------------------- offline page
const offline = read("public/offline.html");
check("offline page exists and brands En.DEV", offline.includes("En.DEV"));
check("offline page explains the offline state (zh + en)", offline.includes("離線") && offline.includes("offline"));
check("offline page has a reload action", offline.includes("location.reload()"));
check("offline page loads no external resources", !/https?:\/\//.test(offline.replace("http://www.w3.org", "")) && !offline.includes("<script src"));
check("offline page uses the site palette", offline.includes("#0A0A0C") && offline.includes("#D9A441"));

// ------------------------------------------------------- registration + layout
const register = read("src/components/PwaRegister.tsx");
check("PwaRegister registers /sw.js", register.includes('register("/sw.js")'));
check("PwaRegister guards on serviceWorker support", register.includes('"serviceWorker" in navigator'));
check("PwaRegister is production-only (no stale dev caches)", register.includes('NODE_ENV !== "production"'));
check("PwaRegister is a client component", register.includes('"use client"'));

const layout = read("src/app/layout.tsx");
check("root layout links the manifest", layout.includes('manifest: "/manifest.webmanifest"'));
check("root layout sets the Apple touch icon", layout.includes('apple: "/apple-touch-icon.png"'));
check("root layout enables the Apple web-app mode", layout.includes("appleWebApp") && layout.includes("capable: true"));
check("root layout renders PwaRegister", layout.includes("<PwaRegister />"));

// ------------------------------------------------- middleware must not redirect
const middleware = read("src/middleware.ts");
const m = middleware.match(/matcher: \[\s*"([^"]+)"\s*\]/);
check("middleware matcher found in source", m !== null);
if (m) {
  // m[1] is the raw TS string-literal body (e.g. `sw\\.js` in source is
  // the value `sw\.js`); decode it before building the RegExp, exactly
  // as Next does when it reads the config.
  const re = new RegExp(JSON.parse(`"${m[1]}"`));
  for (const p of ["/manifest.webmanifest", "/sw.js", "/offline.html", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png", "/apple-touch-icon.png"]) {
    check(`middleware matcher skips ${p}`, !re.test(p));
  }
  for (const p of ["/", "/zh-TW", "/en/projects", "/admin", "/api/contact", "/sitemap.xml"]) {
    check(`middleware matcher still runs for ${p}`, re.test(p));
  }
}

// ------------------------------------------------------------------- summary
console.log(`pwa.test.ts: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
