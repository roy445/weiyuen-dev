// Origin-check regression tests (src/lib/origin-check.ts, src/middleware.ts).
// Run: npx tsx scripts/middleware-origin.test.ts
//
// Regression for the live bug of 2026-12-01: the old check compared the
// Origin host against req.nextUrl.host, which on Render is localhost:10000,
// so EVERY browser POST to /api/* was rejected 403 "Invalid origin.".
// The fix compares against NEXT_PUBLIC_SITE_URL's host plus x-forwarded-host.
import { isBadApiOrigin, siteUrlHost } from "../src/lib/origin-check";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

const base = {
  pathname: "/api/admin/settings",
  method: "POST",
  origin: "https://weiyuen.dev",
  nextUrlHost: "localhost:10000",
  forwardedHost: "weiyuen.dev",
  siteUrlHost: "weiyuen.dev",
};

// 1. Public-origin POST passes (the live bug: this used to 403).
check("public origin + site URL host passes", isBadApiOrigin(base), false);
check("public origin + forwarded host only (no env URL) passes", isBadApiOrigin({ ...base, siteUrlHost: null }), false);
check("public origin + site URL host only (no forwarded host) passes", isBadApiOrigin({ ...base, forwardedHost: null }), false);

// 2. Foreign origin still 403s.
check("foreign origin 403s", isBadApiOrigin({ ...base, origin: "https://evil.example" }), true);
check("foreign origin 403s even with forwarded host present", isBadApiOrigin({ ...base, origin: "https://evil.example", forwardedHost: "weiyuen.dev" }), true);
check("subdomain origin 403s (exact host match only)", isBadApiOrigin({ ...base, origin: "https://app.weiyuen.dev" }), true);

// 3. Origin: null passes (phone webviews); no origin passes (curl/server).
check("Origin: null passes", isBadApiOrigin({ ...base, origin: "null" }), false);
check("no origin passes", isBadApiOrigin({ ...base, origin: null }), false);

// 4. Fallback to req.nextUrl.host only when neither env URL nor
//    forwarded host exists (local dev without NEXT_PUBLIC_SITE_URL).
check("fallback: origin matching nextUrl host passes", isBadApiOrigin({ ...base, siteUrlHost: null, forwardedHost: null, origin: "http://localhost:10000" }), false);
check("fallback: public origin 403s without env/forwarded host", isBadApiOrigin({ ...base, siteUrlHost: null, forwardedHost: null }), true);

// 5. Exemptions and scope.
check("secret login API exempt even for foreign origin", isBadApiOrigin({ ...base, pathname: "/api/abc/login", adminLoginPath: "abc", origin: "https://evil.example" }), false);
check("old /api/auth/login is NOT exempt anymore", isBadApiOrigin({ ...base, pathname: "/api/auth/login", origin: "https://evil.example" }), true);
check("login API exempt only for the configured secret", isBadApiOrigin({ ...base, pathname: "/api/other/login", adminLoginPath: "abc", origin: "https://evil.example" }), true);
check("GET passes regardless of origin", isBadApiOrigin({ ...base, method: "GET", origin: "https://evil.example" }), false);
check("non-API path passes", isBadApiOrigin({ ...base, pathname: "/zh-TW/projects", origin: "https://evil.example" }), false);
check("PATCH is checked", isBadApiOrigin({ ...base, method: "PATCH", origin: "https://evil.example" }), true);
check("DELETE is checked", isBadApiOrigin({ ...base, method: "DELETE", origin: "https://evil.example" }), true);
check("malformed origin 403s", isBadApiOrigin({ ...base, origin: "not a url" }), true);

// 6. siteUrlHost parsing.
check("siteUrlHost parses host", siteUrlHost("https://weiyuen.dev"), "weiyuen.dev");
check("siteUrlHost keeps port", siteUrlHost("http://localhost:3000"), "localhost:3000");
check("siteUrlHost null when unset", siteUrlHost(undefined), null);
check("siteUrlHost null when unparseable", siteUrlHost("::bad::"), null);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
