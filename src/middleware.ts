import { NextRequest, NextResponse } from "next/server";
import { locales, defaultLocale } from "./lib/i18n";
import { isBadApiOrigin, siteUrlHost } from "./lib/origin-check";
import { isAdminEnabled, isAdminPath } from "./lib/admin-gate";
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
// Exception (2026-11-30): /api/auth/login is exempt. Phone in-app browsers
// and webviews send Origin: null or a rewritten origin, which blocked Wei's
// own login with "Invalid origin." Login CSRF is not exploitable here: there
// is a single admin account, init is permanently closed (no attacker account
// to force a login into), and the login route still has its 5-fail / 15-min
// lockout.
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
  });
}
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Admin gate (v6, local-only): when ADMIN_ENABLED is not exactly
  // "true", the admin does not exist — 404 before anything else runs
  // (before the origin check, so a disabled admin never leaks 401/403
  // either). Handlers + the admin layout re-check (defense in depth).
  if (isAdminPath(pathname) && !isAdminEnabled()) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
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
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|favicon.svg|mascot|uploads|studynova-cover.jpg|fluxkit-cover.jpg).*)"] };
