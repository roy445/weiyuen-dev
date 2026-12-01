import { NextRequest, NextResponse } from "next/server";
import { locales, defaultLocale } from "./lib/i18n";
// Locale redirect for the public site root paths, and expose the pathname to layouts
// via a REQUEST header (layouts read request headers, not response headers).
//
// CSRF defense for state-changing API calls (P-06): any POST/PATCH/PUT/DELETE
// to /api/* that carries an Origin header must come from the same host the
// request was sent to. Requests without Origin (curl, server-to-server) pass;
// the admin session cookie is additionally SameSite=Lax + HttpOnly, so a
// cross-site form cannot ride an admin session either. GETs are unaffected.
//
// Exception (2026-11-30): /api/auth/login is exempt. Phone in-app browsers
// and webviews send Origin: null or a rewritten origin, which blocked Wei's
// own login with "Invalid origin." Login CSRF is not exploitable here: there
// is a single admin account, init is permanently closed (no attacker account
// to force a login into), and the login route still has its 5-fail / 15-min
// lockout.
function badApiOrigin(req: NextRequest): boolean {
  if (!req.nextUrl.pathname.startsWith("/api/")) return false;
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) return false;
  if (req.nextUrl.pathname === "/api/auth/login") return false;
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== req.nextUrl.host;
  } catch {
    return true;
  }
}
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (badApiOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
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
// /<locale>/mascot/... and 404.
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|favicon.svg|mascot|uploads).*)"] };
