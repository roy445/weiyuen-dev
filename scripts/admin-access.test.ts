// Hidden-login-URL tests (src/lib/admin-access.ts, src/lib/origin-check.ts).
// Run: npx tsx scripts/admin-access.test.ts
//
// Redesign v7: the admin is back on the public site, but the login page
// lives ONLY at /<ADMIN_LOGIN_PATH> and the login API ONLY at
// /api/<ADMIN_LOGIN_PATH>/login. Matching is exact and case-sensitive;
// an unset, empty or malformed value disables the login entirely (safe
// default — no login page exists anywhere). Test-only secret values are
// used here; the real value is set in the hosting env, never committed.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  getConfiguredLoginPath,
  getAdminLoginPath,
  matchesLoginPath,
  isSecretLoginPath,
  isSecretLoginApiPath,
  secretNotFoundJson,
  SECRET_LOGIN_INTERNAL_PATH,
} from "../src/lib/admin-access";
import { isBadApiOrigin } from "../src/lib/origin-check";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function checkContains(name: string, haystack: string, needle: string) {
  if (haystack.includes(needle)) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: file does not contain ${JSON.stringify(needle)}`); }
}
function checkNotContains(name: string, haystack: string, needle: string) {
  if (!haystack.includes(needle)) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: file still contains ${JSON.stringify(needle)}`); }
}
function read(rel: string): string {
  return readFileSync(join(__dirname, "..", rel), "utf8");
}

// Test-only secret value (never a real secret).
const SECRET = "v7-test-only-secret-9f3k7d";

// 1. Configured-value validation: only a non-empty single segment counts.
check("plain segment is valid", getConfiguredLoginPath(SECRET), SECRET);
check("undefined disables", getConfiguredLoginPath(undefined), null);
check("null disables", getConfiguredLoginPath(null), null);
check("empty string disables", getConfiguredLoginPath(""), null);
check("value with '/' disables (not one segment)", getConfiguredLoginPath("a/b"), null);
check("value with whitespace disables", getConfiguredLoginPath("a b"), null);
check("value with leading slash disables", getConfiguredLoginPath("/abc"), null);

// 2. getAdminLoginPath() reads the live env var.
process.env.ADMIN_LOGIN_PATH = SECRET;
check("env set -> configured", getAdminLoginPath(), SECRET);
delete process.env.ADMIN_LOGIN_PATH;
check("env missing -> disabled", getAdminLoginPath(), null);
process.env.ADMIN_LOGIN_PATH = "";
check("env empty -> disabled", getAdminLoginPath(), null);
delete process.env.ADMIN_LOGIN_PATH;

// 3. Segment matching: exact only, case-sensitive.
check("exact segment matches", matchesLoginPath(SECRET, SECRET), true);
check("wrong segment does not match", matchesLoginPath("wrong-segment", SECRET), false);
check("case differs -> no match", matchesLoginPath("V7-Test-Only-Secret-9f3k7d", SECRET), false);
check("empty configured -> no match", matchesLoginPath(SECRET, null), false);
check("empty segment -> no match", matchesLoginPath("", SECRET), false);
check("undefined segment -> no match", matchesLoginPath(undefined, SECRET), false);
check("prefix of secret -> no match", matchesLoginPath("v7-test-only-secret", SECRET), false);
check("secret with trailing slash -> no match", matchesLoginPath(SECRET + "/", SECRET), false);

// 4. Login page path: exactly /<secret>, nothing else.
check("secret page path matches", isSecretLoginPath(`/${SECRET}`, SECRET), true);
check("page path without leading slash -> no match", isSecretLoginPath(SECRET, SECRET), false);
check("page path with trailing slash -> no match", isSecretLoginPath(`/${SECRET}/`, SECRET), false);
check("wrong page path -> no match", isSecretLoginPath("/wrong-segment", SECRET), false);
check("/admin is not the secret page", isSecretLoginPath("/admin", SECRET), false);
check("/admin/login is not the secret page", isSecretLoginPath("/admin/login", SECRET), false);
check("/login is not the secret page", isSecretLoginPath("/login", SECRET), false);
check("unset secret -> no page path matches", isSecretLoginPath(`/${SECRET}`, null), false);

// 5. Login API path: exactly /api/<secret>/login, nothing else.
check("secret API path matches", isSecretLoginApiPath(`/api/${SECRET}/login`, SECRET), true);
check("old /api/auth/login is not the secret API", isSecretLoginApiPath("/api/auth/login", SECRET), false);
check("wrong secret API -> no match", isSecretLoginApiPath("/api/wrong-segment/login", SECRET), false);
check("API path with trailing slash -> no match", isSecretLoginApiPath(`/api/${SECRET}/login/`, SECRET), false);
check("API path without /login -> no match", isSecretLoginApiPath(`/api/${SECRET}`, SECRET), false);
check("unset secret -> no API path matches", isSecretLoginApiPath(`/api/${SECRET}/login`, null), false);

// 6. Helpers.
check("internal rewrite target is /login", SECRET_LOGIN_INTERNAL_PATH, "/login");
check("secretNotFoundJson is a 404", secretNotFoundJson().status, 404);

// 7. Origin-check exemption moved to the secret login API path.
const base = {
  pathname: "/api/admin/settings",
  method: "POST",
  origin: "https://evil.example",
  nextUrlHost: "localhost:10000",
  forwardedHost: "weiyuen.dev",
  siteUrlHost: "weiyuen.dev",
};
check("secret login API exempt even for foreign origin", isBadApiOrigin({ ...base, pathname: `/api/${SECRET}/login`, adminLoginPath: SECRET }), false);
check("old /api/auth/login is NOT exempt anymore", isBadApiOrigin({ ...base, pathname: "/api/auth/login" }), true);
check("login API exempt only for the configured secret", isBadApiOrigin({ ...base, pathname: "/api/other/login", adminLoginPath: SECRET }), true);
check("secret login API checked normally when secret unset", isBadApiOrigin({ ...base, pathname: `/api/${SECRET}/login` }), true);
check("ordinary admin API still checked", isBadApiOrigin(base), true);

// 8. Route-shape assertions (static, no server needed): the old login
// surfaces are 404 stubs, the new ones enforce the secret, and nothing
// references the removed v6 gate anymore.
const middlewareSrc = read("src/middleware.ts");
checkContains("middleware rewrites the secret path", middlewareSrc, "NextResponse.rewrite");
checkContains("middleware 404s the internal login route", middlewareSrc, "SECRET_LOGIN_INTERNAL_PATH");
checkNotContains("middleware no longer imports admin-gate", middlewareSrc, "admin-gate");
checkNotContains("middleware has no ADMIN_ENABLED", middlewareSrc, "ADMIN_ENABLED");
const redirectCount = (middlewareSrc.match(/NextResponse\.redirect\(/g) ?? []).length;
check("middleware has only the two public redirects (/ and locale)", redirectCount, 2);
const loginPageSrc = read("src/app/login/page.tsx");
checkContains("login page checks the secret server-side", loginPageSrc, "isSecretLoginPath");
checkContains("login page 404s on mismatch", loginPageSrc, "notFound()");
checkNotContains("login page has no admin wording", loginPageSrc, "管理後台");
const loginFormSrc = read("src/app/login/LoginForm.tsx");
checkContains("login form heading is neutral 登入", loginFormSrc, ">登入<");
checkNotContains("login form has no 後台 wording", loginFormSrc, "後台");
// "admin" appears once in code only — router.push("/admin") after a
// successful login — never as visible page text. Strip that line so this
// check guards the copy the user actually sees.
const loginFormVisible = loginFormSrc.replace('router.push("/admin")', "");
checkNotContains("login form shows no admin wording", loginFormVisible, "admin");
checkContains("login form posts to the secret API path", loginFormSrc, "/api/${segment}/login");
const loginApiSrc = read("src/app/api/[secret]/login/route.ts");
checkContains("login API checks the secret first", loginApiSrc, "matchesLoginPath");
checkContains("login API keeps the TOTP hook point", loginApiSrc, "TOTP HOOK");
checkContains("login API keeps dummy-hash timing defense", loginApiSrc, "DUMMY_PASSWORD_HASH");
checkContains("login API keeps per-IP rate limit", loginApiSrc, "loginRateLimited");
checkContains("login API keeps session creation", loginApiSrc, "createSession");
checkContains("login API returns { ok: true }", loginApiSrc, "{ ok: true }");
const oldLoginApiSrc = read("src/app/api/auth/login/route.ts");
checkContains("old login API is a 404 stub", oldLoginApiSrc, "status: 404");
checkNotContains("old login API has no gate import", oldLoginApiSrc, "admin-gate");
const oldLoginPageSrc = read("src/app/admin/login/page.tsx");
checkContains("old login page is a notFound stub", oldLoginPageSrc, "notFound()");
const adminLayoutSrc = read("src/app/admin/layout.tsx");
checkNotContains("admin layout has no gate import", adminLayoutSrc, "admin-gate");
checkNotContains("admin layout never redirects to a login URL", adminLayoutSrc, "ADMIN_LOGIN_PATH");
// Redesign v7 TOTP: the layout DOES redirect — but only in-admin, to
// /admin/totp-setup, when the admin has not enrolled yet. That target
// is a fixed public admin path, never the secret login URL, so it leaks
// nothing. Exactly one redirect call may exist, and it must be that one.
const redirectCalls = (adminLayoutSrc.match(/redirect\(/g) ?? []).length;
check("admin layout has exactly one redirect (forced TOTP setup)", redirectCalls, 1);
checkContains("admin layout redirects only to the TOTP setup page", adminLayoutSrc, 'redirect("/admin/totp-setup")');
checkContains("admin layout 404s unauthenticated access", adminLayoutSrc, "notFound()");
const adminGateSrc = read("src/lib/admin-gate.ts");
checkContains("admin-gate.ts is a superseded stub", adminGateSrc, "Superseded in redesign v7");
checkNotContains("admin-gate.ts exports nothing", adminGateSrc, "export function");
const envExampleSrc = read(".env.example");
checkContains(".env.example documents ADMIN_LOGIN_PATH", envExampleSrc, "ADMIN_LOGIN_PATH=change-me-to-a-long-random-path");
checkNotContains(".env.example has no ADMIN_ENABLED", envExampleSrc, "ADMIN_ENABLED");
checkContains(".env.example lockout is 3 per 30 minutes", envExampleSrc, "LOGIN_MAX_ATTEMPTS=3");
checkContains(".env.example lockout minutes are 30", envExampleSrc, "LOGIN_LOCKOUT_MINUTES=30");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
