// Hidden admin login URL (redesign v7).
//
// The admin is back on the public site, but there is no public link to
// it and no login page at any fixed path: the login page lives ONLY at
// /<ADMIN_LOGIN_PATH> and the login API ONLY at
// /api/<ADMIN_LOGIN_PATH>/login. ADMIN_LOGIN_PATH is a long random path
// segment set in the hosting env (Render) and never committed; when it
// is unset or empty, no login page exists anywhere (safe default).
//
// NOTE (verified 2026-12-06): the login page CANNOT be a second top-level
// dynamic segment src/app/[loginPath]/page.tsx — Next.js 14 refuses two
// different slug names for the same dynamic path ('locale' !==
// 'loginPath', `next build` fails at route collection) because
// src/app/[locale] already owns the single-segment path. So the page
// lives at the fixed internal route src/app/login/page.tsx and the
// middleware REWRITES /<ADMIN_LOGIN_PATH> to it (the browser URL stays
// the secret path — no redirect, so nothing leaks the secret); direct
// requests to /login return 404 in middleware, and the page itself
// re-checks the original path from the x-pathname header. The login API
// has no such conflict (static /api/auth/login coexists with dynamic
// /api/[secret]/login), so it uses the dynamic segment as specified.
//
// Edge-safe: imports only next/server.
import { NextResponse } from "next/server";

/** Fixed internal route the middleware rewrites the secret URL to. Never linked anywhere; direct requests 404. */
export const SECRET_LOGIN_INTERNAL_PATH = "/login";

/**
 * Validate a configured login-path value. Returns the value when it is a
 * usable single URL segment, null otherwise: unset, empty, containing a
 * "/" (would not be one segment) or whitespace are all disabled (safe
 * default — no login page exists anywhere).
 */
export function getConfiguredLoginPath(value: string | undefined | null): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0) return null;
  if (value.includes("/") || /\s/.test(value)) return null;
  return value;
}

/** The configured secret login path from the environment, or null when unset/invalid. */
export function getAdminLoginPath(): string | null {
  return getConfiguredLoginPath(process.env.ADMIN_LOGIN_PATH);
}

/** Exact, case-sensitive match of one URL segment against the configured secret. */
export function matchesLoginPath(segment: string | undefined | null, configured: string | null | undefined): boolean {
  if (!segment || !configured) return false;
  return segment === configured;
}

/** True when the request path is exactly the secret login page URL (/<ADMIN_LOGIN_PATH>). */
export function isSecretLoginPath(pathname: string, configured?: string | null): boolean {
  const secret = configured ?? getAdminLoginPath();
  if (!secret) return false;
  return pathname === `/${secret}`;
}

/** True when the request path is exactly the secret login API URL (/api/<ADMIN_LOGIN_PATH>/login). */
export function isSecretLoginApiPath(pathname: string, configured?: string | null): boolean {
  const secret = configured ?? getAdminLoginPath();
  if (!secret) return false;
  return pathname === `/api/${secret}/login`;
}

/** True when the request path is exactly the secret TOTP API URL (/api/<ADMIN_LOGIN_PATH>/totp). */
export function isSecretTotpApiPath(pathname: string, configured?: string | null): boolean {
  const secret = configured ?? getAdminLoginPath();
  if (!secret) return false;
  return pathname === `/api/${secret}/totp`;
}

/** Generic 404 JSON used when a secret-gated route is hit with the wrong (or no) secret. */
export function secretNotFoundJson(): NextResponse {
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}
