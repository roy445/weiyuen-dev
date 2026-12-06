// Error-log catalog / formatting unit checks (src/lib/error-log-format.ts).
// (The schedule-validation checks that lived here were removed 2026-12-06
// with the whole theme system — isValidSchedulesJson no longer exists.)
// Run: npx tsx scripts/error-log.test.ts
import {
  ERROR_CODE_CATALOG,
  errorCodeTone,
  formatErrorLogLine,
  formatTaipei,
  parseErrorDetail,
} from "../src/lib/error-log-format";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

// 1. Code catalog: all seven codes, bilingual, Chinese-first text.
for (const code of ["E_ORIGIN_403", "E_AUTH_401", "E_VALIDATION_400", "E_DB_500", "E_NETWORK", "E_CLIENT_SAVE", "E_EMAIL"]) {
  check(`catalog has ${code}`, code in ERROR_CODE_CATALOG, true);
  check(`catalog ${code} has zh + en`, !!ERROR_CODE_CATALOG[code]?.zh && !!ERROR_CODE_CATALOG[code]?.en, true);
}
check("catalog E_ORIGIN_403 zh", ERROR_CODE_CATALOG.E_ORIGIN_403.zh, "來源不符，已阻擋");
check("catalog E_AUTH_401 zh", ERROR_CODE_CATALOG.E_AUTH_401.zh, "未登入或工作階段已過期");
check("catalog E_VALIDATION_400 zh", ERROR_CODE_CATALOG.E_VALIDATION_400.zh, "送出的資料不正確");
check("catalog E_DB_500 zh", ERROR_CODE_CATALOG.E_DB_500.zh, "資料庫寫入失敗");
check("catalog E_NETWORK zh", ERROR_CODE_CATALOG.E_NETWORK.zh, "連不到伺服器");
check("catalog E_CLIENT_SAVE zh", ERROR_CODE_CATALOG.E_CLIENT_SAVE.zh, "儲存要求失敗");
check("catalog E_EMAIL zh", ERROR_CODE_CATALOG.E_EMAIL.zh, "寄信失敗");

// 2. Badge tones by category.
check("tone E_ORIGIN_403 = red", errorCodeTone("E_ORIGIN_403"), "red");
check("tone E_DB_500 = red", errorCodeTone("E_DB_500"), "red");
check("tone E_AUTH_401 = amber", errorCodeTone("E_AUTH_401"), "amber");
check("tone E_VALIDATION_400 = amber", errorCodeTone("E_VALIDATION_400"), "amber");
check("tone E_NETWORK = slate", errorCodeTone("E_NETWORK"), "slate");
check("tone E_CLIENT_SAVE = slate", errorCodeTone("E_CLIENT_SAVE"), "slate");

// 3. Taipei time formatting (UTC+8; 14:19:45Z = 22:19:45 Taipei).
check("formatTaipei converts to Asia/Taipei", formatTaipei(new Date("2026-12-01T14:19:45.000Z")), "2026-12-01 22:19:45");
check("formatTaipei accepts ISO string", formatTaipei("2026-12-01T14:19:45.000Z"), "2026-12-01 22:19:45");
check("formatTaipei null = empty", formatTaipei(null), "");

// 4. Copyable one-line format (the exact shape the admin copies).
const full = formatErrorLogLine({
  code: "E_ORIGIN_403",
  message: "來源不符，已阻擋儲存",
  detail: JSON.stringify({ route: "/api/admin/settings", key: "site_status", status: 403, origin: "present" }),
  createdAt: new Date("2026-12-01T14:19:45.000Z"),
});
check(
  "copy line: full detail",
  full,
  "[2026-12-01 22:19:45] E_ORIGIN_403 — 來源不符，已阻擋儲存（/api/admin/settings，key=site_status，HTTP 403）",
);
check(
  "copy line: no detail = no parens",
  formatErrorLogLine({ code: "E_NETWORK", message: "連不到伺服器", detail: null, createdAt: new Date("2026-12-01T14:19:45.000Z") }),
  "[2026-12-01 22:19:45] E_NETWORK — 連不到伺服器",
);
check(
  "copy line: partial detail (route only)",
  formatErrorLogLine({ code: "E_DB_500", message: "資料庫寫入失敗", detail: JSON.stringify({ route: "/api/admin/projects" }), createdAt: new Date("2026-12-01T14:19:45.000Z") }),
  "[2026-12-01 22:19:45] E_DB_500 — 資料庫寫入失敗（/api/admin/projects）",
);

// 5. Detail parsing is forgiving.
check("parseErrorDetail parses JSON", JSON.stringify(parseErrorDetail(JSON.stringify({ route: "/x", status: 500 }))), JSON.stringify({ route: "/x", status: 500 }));
check("parseErrorDetail null = {}", JSON.stringify(parseErrorDetail(null)), "{}");
check("parseErrorDetail garbage = {}", JSON.stringify(parseErrorDetail("{nope")), "{}");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
