// Origin check for state-changing /api/* calls (CSRF defense, P-06).
// Pure logic, no Next imports — unit-tested by scripts/middleware-origin.test.ts.
//
// Why the allow-set is built this way (live bug, 2026-12-01): the old check
// compared the request Origin host against `req.nextUrl.host`, which on
// Render is `localhost:10000` (the internal port the platform proxies to),
// so EVERY browser POST to /api/* was rejected 403 "Invalid origin.".
// The public host the browser actually sees arrives either in
// NEXT_PUBLIC_SITE_URL (the site's own URL, set in Render env) or in the
// `x-forwarded-host` header the proxy adds. `req.nextUrl.host` is only a
// fallback when neither exists (e.g. local dev without the env var).
//
// `Origin: null` passes: phone in-app browsers / webviews send it, and a
// SameSite=Lax HttpOnly session cookie cannot ride a null-origin cross-site
// request anyway; `requireAdmin` still guards every admin route.

export type ApiOriginInput = {
  pathname: string;
  method: string;
  /** Raw Origin header value, or null when absent. */
  origin: string | null;
  /** Host the request was sent to (req.nextUrl.host). */
  nextUrlHost: string;
  /** First value of the x-forwarded-host header, or null when absent. */
  forwardedHost: string | null;
  /** Host parsed from NEXT_PUBLIC_SITE_URL, or null when unset/unparseable. */
  siteUrlHost: string | null;
  /** Validated ADMIN_LOGIN_PATH value, or null when unset/invalid. The
      secret login API path is exempt from the origin check (see below);
      any other /api/<segment>/login path is checked normally. */
  adminLoginPath?: string | null;
};

/** Parse a site URL env value to its host; null when unset or unparseable. */
export function siteUrlHost(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    return new URL(raw).host;
  } catch {
    return null;
  }
}

/** True when the request must be rejected as a cross-origin API call. */
export function isBadApiOrigin(input: ApiOriginInput): boolean {
  if (!input.pathname.startsWith("/api/")) return false;
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(input.method)) return false;
  // Login exemption (redesign v7): the login API lives ONLY at
  // /api/<ADMIN_LOGIN_PATH>/login. Phone webviews send Origin: null or a
  // rewritten origin; login CSRF is not exploitable here (single admin,
  // init permanently closed, per-IP lockout still applies). The old
  // /api/auth/login path no longer exists and is NOT exempt. The TOTP
  // second-step API (/api/<ADMIN_LOGIN_PATH>/totp) is exempt for the
  // same reason — it is the same login flow, one step later, and it
  // still requires the pending session cookie plus the per-IP lockout.
  if (input.adminLoginPath && (input.pathname === `/api/${input.adminLoginPath}/login` || input.pathname === `/api/${input.adminLoginPath}/totp`)) return false;
  const origin = input.origin;
  if (!origin || origin === "null") return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return true;
  }
  const allowed = new Set<string>();
  if (input.siteUrlHost) allowed.add(input.siteUrlHost);
  if (input.forwardedHost) allowed.add(input.forwardedHost);
  // Fall back to the request host only when neither the env URL nor the
  // forwarded host is available (local dev without NEXT_PUBLIC_SITE_URL).
  if (allowed.size === 0) allowed.add(input.nextUrlHost);
  return !allowed.has(originHost);
}
