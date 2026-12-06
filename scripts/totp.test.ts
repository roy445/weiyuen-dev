// TOTP 2FA tests (src/lib/totp.ts, src/lib/auth.ts lockout defaults,
// secret-path gating for /api/[secret]/totp).
// Run: npx tsx scripts/totp.test.ts
//
// Redesign v7: password first, then a 6-digit TOTP code (or a single-use
// backup code) as the second step. The pending session only becomes
// usable after the code verifies; TOTP failures count toward the same
// per-IP lockout as password failures (default 3 attempts / 30 min).
// Test-only secret values are used here; the real ADMIN_LOGIN_PATH is
// set in the hosting env, never committed.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { generateSync } from "otplib";
import QRCode from "qrcode";
import {
  generateSecret,
  getOtpAuthUrl,
  verifyTotp,
  generateTotpCode,
  generateBackupCodes,
  normalizeBackupCode,
  hashBackupCode,
  verifyBackupCode,
  BACKUP_CODE_COUNT,
} from "../src/lib/totp";
import { loginRateLimited, recordFailedLogin, clearLoginAttempts } from "../src/lib/auth";
import { matchesLoginPath, isSecretTotpApiPath, secretNotFoundJson } from "../src/lib/admin-access";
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
function read(rel: string): string {
  return readFileSync(join(__dirname, "..", rel), "utf8");
}

// Test-only secret value (never a real secret).
const SECRET = "v7-test-only-secret-9f3k7d";

// 1. Secret generation: 32-char base32, unique per call.
const s1 = generateSecret();
const s2 = generateSecret();
check("secret is 32-char base32", /^[A-Z2-7]{32}$/.test(s1), true);
check("secrets differ", s1 !== s2, true);

// 2. otpauth URL: issuer En.DEV, label = admin email.
const url = getOtpAuthUrl(s1, "admin@example.com");
check("otpauth URL scheme", url.startsWith("otpauth://totp/"), true);
check("otpauth URL issuer is En.DEV", url.includes("issuer=En.DEV"), true);
check("otpauth URL carries the secret", url.includes(`secret=${s1}`), true);

// 3. A QR code renders from the otpauth URL (what the setup page
// shows — the route turns the same URL into a PNG data URL).
const qrModules = QRCode.create(url).modules.size;
check("QR code renders from the otpauth URL", qrModules > 0, true);

// 4. TOTP generate/verify round-trip.
const now = Math.floor(Date.now() / 1000);
const code = generateTotpCode(s1);
check("generated code is 6 digits", /^\d{6}$/.test(code), true);
check("valid code passes", verifyTotp(code, s1), true);
check("wrong code fails", verifyTotp("000000", s1), false);
check("code from another secret fails", verifyTotp(generateTotpCode(s2), s1), false);
check("short code fails", verifyTotp("12345", s1), false);
check("non-numeric code fails", verifyTotp("abcdef", s1), false);
check("empty code fails", verifyTotp("", s1), false);
check("empty secret fails", verifyTotp(code, ""), false);
check("code with spaces passes (normalised)", verifyTotp(`${code.slice(0, 3)} ${code.slice(3)}`, s1), true);

// 5. ±1 time step accepted, ±2 rejected (clock-skew window).
const prevStep = generateSync({ secret: s1, epoch: now - 30 });
const nextStep = generateSync({ secret: s1, epoch: now + 30 });
const twoBack = generateSync({ secret: s1, epoch: now - 60 });
const twoFwd = generateSync({ secret: s1, epoch: now + 60 });
check("previous-step code accepted", verifyTotp(prevStep, s1), true);
check("next-step code accepted", verifyTotp(nextStep, s1), true);
check("two-steps-back code rejected", verifyTotp(twoBack, s1), false);
check("two-steps-forward code rejected", verifyTotp(twoFwd, s1), false);

// 6. Backup codes: 10 codes, XXXX-XXXX, unambiguous alphabet, unique.
const codes = generateBackupCodes();
check("10 backup codes", codes.length, BACKUP_CODE_COUNT);
check("backup code format XXXX-XXXX", codes.every((c) => /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)), true);
check("backup codes have no 0/O/1/I/L", codes.every((c) => !/[01OIL]/.test(c)), true);
check("backup codes unique", new Set(codes).size, codes.length);
check("normalise lower-case + spaces", normalizeBackupCode(" abcd-efgh "), "ABCDEFGH");
check("normalise strips hyphens", normalizeBackupCode("ABCD-EFGH"), "ABCDEFGH");

// 7. Backup-code hash/verify/single-use.
const hashes = codes.map(hashBackupCode);
check("hash is 64-char hex", /^[0-9a-f]{64}$/.test(hashes[0]), true);
check("same code hashes the same", hashBackupCode(codes[0]), hashes[0]);
check("different codes hash differently", hashes[0] !== hashes[1], true);
const matched = verifyBackupCode(codes[0], hashes);
check("valid backup code verifies", matched, hashes[0]);
check("valid backup code, lower-case + no hyphen", verifyBackupCode(codes[1].toLowerCase().replace("-", ""), hashes), hashes[1]);
check("wrong backup code fails", verifyBackupCode("ZZZZ-ZZZZ", hashes), null);
// Single-use: once the matched hash is consumed (removed from the
// unused list — the route does this with used_at), it never verifies again.
const remaining = hashes.filter((h) => h !== matched);
check("used backup code rejected second time", verifyBackupCode(codes[0], remaining), null);
check("other unused codes still verify", verifyBackupCode(codes[2], remaining), hashes[2]);

// 8. Lockout defaults: 3 attempts / 30 min, env unset (auth.ts pure
// functions — no DB, no server needed).
delete process.env.LOGIN_MAX_ATTEMPTS;
delete process.env.LOGIN_LOCKOUT_MINUTES;
const keyA = `totp-test-${Date.now()}-a`;
check("fresh key not limited", loginRateLimited(keyA), false);
recordFailedLogin(keyA);
check("1 failure not limited", loginRateLimited(keyA), false);
recordFailedLogin(keyA);
check("2 failures not limited", loginRateLimited(keyA), false);
recordFailedLogin(keyA);
check("3 failures limited (default max 3)", loginRateLimited(keyA), true);
clearLoginAttempts(keyA);
check("clearing attempts un-limits", loginRateLimited(keyA), false);
// Env overrides still work.
process.env.LOGIN_MAX_ATTEMPTS = "2";
const keyB = `totp-test-${Date.now()}-b`;
recordFailedLogin(keyB);
check("override max=2: 1 failure not limited", loginRateLimited(keyB), false);
recordFailedLogin(keyB);
check("override max=2: 2 failures limited", loginRateLimited(keyB), true);
delete process.env.LOGIN_MAX_ATTEMPTS;
delete process.env.LOGIN_LOCKOUT_MINUTES;

// 9. Secret-path gating for the TOTP endpoint (unit level, via
// admin-access helpers — the route itself 404s before any DB access).
check("totp path matches for the configured secret", isSecretTotpApiPath(`/api/${SECRET}/totp`, SECRET), true);
check("totp path rejects a wrong segment", isSecretTotpApiPath("/api/wrong-segment/totp", SECRET), false);
check("totp path rejects the login path", isSecretTotpApiPath(`/api/${SECRET}/login`, SECRET), false);
check("matchesLoginPath rejects a totp segment as a login segment", matchesLoginPath("totp", SECRET), false);
check("secretNotFoundJson is a 404", secretNotFoundJson().status, 404);
const base = {
  pathname: `/api/${SECRET}/totp`,
  method: "POST",
  origin: "https://evil.example",
  nextUrlHost: "localhost:10000",
  forwardedHost: "weiyuen.dev",
  siteUrlHost: "weiyuen.dev",
};
check("secret totp API exempt even for foreign origin", isBadApiOrigin({ ...base, adminLoginPath: SECRET }), false);
check("totp API checked normally when secret unset", isBadApiOrigin({ ...base, pathname: `/api/${SECRET}/totp` }), true);
check("totp API exempt only for the configured secret", isBadApiOrigin({ ...base, pathname: "/api/other/totp", adminLoginPath: SECRET }), true);

// 10. Route-shape assertions (static, no server needed).
const totpRouteSrc = read("src/app/api/[secret]/totp/route.ts");
checkContains("totp route checks the secret first", totpRouteSrc, "matchesLoginPath");
checkContains("totp route uses the pending session only", totpRouteSrc, "getPendingAdmin");
checkContains("totp route flips the session to verified", totpRouteSrc, "markSessionTotpVerified");
checkContains("totp route counts failures toward lockout", totpRouteSrc, "recordFailedLogin");
checkContains("totp route consumes backup codes", totpRouteSrc, "verifyBackupCode");
checkContains("totp route clears attempts on success", totpRouteSrc, "clearLoginAttempts");
const loginRouteSrc = read("src/app/api/[secret]/login/route.ts");
checkContains("login route returns totpRequired", loginRouteSrc, "totpRequired");
checkContains("login route creates a pending session for TOTP admins", loginRouteSrc, "totpVerified: false");
checkContains("login route creates a verified session when TOTP is off", loginRouteSrc, "totpVerified: true");
const authSrc = read("src/lib/auth.ts");
checkContains("lockout default is 3 attempts", authSrc, "LOGIN_MAX_ATTEMPTS ?? 3");
checkContains("lockout default is 30 minutes", authSrc, "LOGIN_LOCKOUT_MINUTES ?? 30");
checkContains("getCurrentAdmin requires a verified session", authSrc, "eq(adminSessions.totpVerified, true)");
checkContains("getPendingAdmin exists", authSrc, "getPendingAdmin");
const schemaSrc = read("src/lib/db/schema.ts");
checkContains("schema has totp_secret", schemaSrc, "totpSecret");
checkContains("schema has totp_enabled", schemaSrc, "totpEnabled");
checkContains("schema has totp_verified on sessions", schemaSrc, "totpVerified");
checkContains("schema has admin_backup_codes", schemaSrc, "adminBackupCodes");
const migrationSrc = read("drizzle/0008_totp_2fa.sql");
checkContains("migration adds totp_secret", migrationSrc, "totp_secret");
checkContains("migration adds totp_enabled", migrationSrc, "totp_enabled");
checkContains("migration adds totp_verified", migrationSrc, "totp_verified");
checkContains("migration creates admin_backup_codes", migrationSrc, "admin_backup_codes");
checkContains("migration notes db:migrate on Wei's PC", migrationSrc, "npm run db:migrate");
const layoutSrc = read("src/app/admin/layout.tsx");
checkContains("layout forces TOTP setup", layoutSrc, "/admin/totp-setup");
const setupPageSrc = read("src/app/admin/totp-setup/page.tsx");
checkContains("setup page renders the form", setupPageSrc, "TotpSetupForm");
const loginFormSrc = read("src/app/login/LoginForm.tsx");
checkContains("login form posts the second step to the totp API", loginFormSrc, "/api/${segment}/totp");
checkContains("login form has a backup-code toggle", loginFormSrc, "改用備用碼");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
