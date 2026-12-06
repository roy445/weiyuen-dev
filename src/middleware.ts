import { NextRequest, NextResponse } from "next/server";
import { locales, defaultLocale } from "./lib/i18n";
import { isBadApiOrigin, siteUrlHost } from "./lib/origin-check";
import { getAdminLoginPath, isSecretLoginPath, SECRET_LOGIN_INTERNAL_PATH } from "./lib/admin-access";
// Locale redirect for the public site root paths, and expose the pathname to layouts
// via a REQUEST header (layouts read request headers, not response headers).
//
// CSRF defense for state-changing API calls (P-06): any POST/PATCH/PUT/DELETE
// to /api/* that carries an Origin header must come from the site's own
// host — NEXT_PUBLIC_SITE_URL's host, or the x-forwarded-host the proxy
// reports. The old check compared against req.nextUrl.host, which on Render
// is localhost:10000, so every browser POST was rejected 403 (live bug
// 2026-12-01). Requests without Origin (curl, server-to-server) pass; the
// admin session cookie is additionally SameSite=Lax + HttpOnly, so a
// cross-site form cannot ride an admin session either. GETs are unaffected.
//
// Exception (redesign v7): the login API at /api/<ADMIN_LOGIN_PATH>/login
// and its TOTP second step at /api/<ADMIN_LOGIN_PATH>/totp are exempt.
// Phone in-app browsers and webviews send Origin: null or a
// rewritten origin, which blocked Wei's own login with "Invalid origin."
// Login CSRF is not exploitable here: there is a single admin account,
// init is permanently closed (no attacker account to force a login into),
// and the login route still has its per-IP lockout.
//
// Rejections carry code E_ORIGIN_403 so the admin client can report them
// to /api/admin/error-logs (middleware runs on Edge and cannot write the
// DB directly — see src/lib/error-log.ts).
function badApiOrigin(req: NextRequest): boolean {
  return isBadApiOrigin({
    pathname: req.nextUrl.pathname,
    method: req.method,
    origin: req.headers.get("origin"),
    nextUrlHost: req.nextUrl.host,
    forwardedHost: req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || null,
    siteUrlHost: siteUrlHost(process.env.NEXT_PUBLIC_SITE_URL),
    adminLoginPath: getAdminLoginPath(),
  });
}
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Hidden login URL (redesign v7): /<ADMIN_LOGIN_PATH> serves the login
  // page via a REWRITE to the internal /login route — the browser URL
  // stays the secret path, and no redirect anywhere leaks the secret.
  // The x-pathname header lets the page verify the original request path.
  // When ADMIN_LOGIN_PATH is unset, this branch never matches and no
  // login page exists anywhere (safe default).
  if (isSecretLoginPath(pathname)) {
    const headers = new Headers(req.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.rewrite(new URL(SECRET_LOGIN_INTERNAL_PATH, req.url), { request: { headers } });
  }
  // The internal login route is only a rewrite target: a direct request
  // to it behaves as if it does not exist.
  if (pathname === SECRET_LOGIN_INTERNAL_PATH) {
    return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  if (badApiOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin.", code: "E_ORIGIN_403" }, { status: 403 });
  }
  if (pathname === "/") { return NextResponse.redirect(new URL(`/${defaultLocale}`, req.url)); }
  if (pathname.startsWith("/admin") || pathname.startsWith("/api") || pathname === "/sitemap.xml" || pathname === "/robots.txt") {
    const headers = new Headers(req.headers);
    headers.set("x-pathname", pathname);
    return NextResponse.next({ request: { headers } });
  }
  const first = pathname.split("/")[1];
  if (!(locales as readonly string[]).includes(first)) {
    return NextResponse.redirect(new URL(`/${defaultLocale}${pathname}`, req.url));
  }
  const headers = new Headers(req.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}
// "mascot" keeps /mascot/*.png (public/mascot, the mascot PNGs) out of the
// locale redirect below — otherwise every mascot image would 302 to
// /<locale>/mascot/... and 404. "studynova-cover.jpg" is the same case:
// the StudyNova cover Wei uploaded to public/studynova-cover.jpg
// (2026-12-06) must serve at its plain path, otherwise the cover
// (next/image + og:image) 404s. "fluxkit-cover.jpg" is the same case:
// the FLUXKIT cover Wei will upload to public/fluxkit-cover.jpg
// (2026-12-06 publish prep) must serve at its plain path for the same
// reason — added before the file exists so the deploy that carries the
// seed wiring already serves it.
// PWA files (redesign v9 Part 2) are plain public files and must serve
// at their root paths: /manifest.webmanifest, /sw.js, /offline.html and
// the PWA icons. Without these exclusions the locale redirect below
// would 302 them to /<locale>/... and the install would break.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|favicon.svg|manifest.webmanifest|sw\\.js|offline\\.html|icon-192\\.png|icon-512\\.png|icon-maskable-512\\.png|apple-touch-icon\\.png|mascot|uploads|studynova-cover.jpg|fluxkit-cover.jpg).*)"] };
