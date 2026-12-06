// Admin-gate tests (src/lib/admin-gate.ts, src/middleware.ts gate).
// Run: npx tsx scripts/admin-gate.test.ts
//
// Redesign v6 made the admin LOCAL-ONLY: unless ADMIN_ENABLED is exactly
// "true", /admin/*, /api/admin/* and /api/auth/login must behave as if
// they do not exist (404). Default is SAFE — a missing variable means OFF.
import { isAdminEnabled, isAdminEnabledFrom, isAdminPath, adminGateResponse } from "../src/lib/admin-gate";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

// 1. Flag parsing: only the exact string "true" enables the admin.
check("exact 'true' enables", isAdminEnabledFrom("true"), true);
check("missing var disables (safe default)", isAdminEnabledFrom(undefined), false);
check("'false' disables", isAdminEnabledFrom("false"), false);
check("empty string disables", isAdminEnabledFrom(""), false);
check("'1' disables (not truthy-string)", isAdminEnabledFrom("1"), false);
check("'yes' disables", isAdminEnabledFrom("yes"), false);
check("'TRUE' disables (case-sensitive)", isAdminEnabledFrom("TRUE"), false);
check("' true' disables (no trimming)", isAdminEnabledFrom(" true"), false);

// 2. isAdminEnabled() reads the live env var.
process.env.ADMIN_ENABLED = "true";
check("env 'true' -> enabled", isAdminEnabled(), true);
process.env.ADMIN_ENABLED = "false";
check("env 'false' -> disabled", isAdminEnabled(), false);
delete process.env.ADMIN_ENABLED;
check("env missing -> disabled", isAdminEnabled(), false);

// 3. Gated paths: every admin surface is blocked when off, allowed when on.
const gatedPaths = [
  "/admin",
  "/admin/login",
  "/admin/projects",
  "/admin/projects/abc/edit",
  "/admin/orders/123",
  "/admin/settings",
  "/api/admin",
  "/api/admin/projects",
  "/api/admin/orders/123",
  "/api/admin/orders/123/email",
  "/api/admin/settings",
  "/api/admin/ai-import",
  "/api/auth/login",
];
for (const p of gatedPaths) check(`gated path ${p}`, isAdminPath(p), true);

// 4. Public paths must NEVER be gated (a gate miss here would break the site).
const publicPaths = [
  "/",
  "/zh-TW",
  "/zh-TW/projects",
  "/en/contact",
  "/zh-TW/order/abc123",
  "/api/health",
  "/api/contact",
  "/api/analytics/event",
  "/api/order/abc123",
  "/api/auth/logout",
  "/api/auth/init",
  "/sitemap.xml",
  "/robots.txt",
  "/adminx",
  "/administrator",
  "/api/adminx",
  "/api/admin-projects",
  "/api/auth/login-attempts",
];
for (const p of publicPaths) check(`public path ${p} not gated`, isAdminPath(p), false);

// 5. Handler gate response: 404 JSON when off, null (proceed) when on.
delete process.env.ADMIN_ENABLED;
const off = adminGateResponse();
check("gate off -> returns a response", off !== null, true);
check("gate off -> 404 status", off?.status, 404);
process.env.ADMIN_ENABLED = "true";
check("gate on -> null (handler proceeds)", adminGateResponse(), null);
process.env.ADMIN_ENABLED = "false";
check("gate 'false' -> 404 status", adminGateResponse()?.status, 404);
delete process.env.ADMIN_ENABLED;

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
