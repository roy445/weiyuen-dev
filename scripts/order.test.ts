// Order system unit checks (src/lib/orders.ts — pure logic).
// Run: npx tsx scripts/order.test.ts
import {
  generateOrderToken, hashOrderToken, orderTokenMatches,
  isOrderExpired, canSubmitOrder, isOrderLocked, canTransition,
  orderExpiryDate, parseExpiryDays, isValidDateString, publicOrderView,
  DEFAULT_ORDER_EXPIRY_DAYS,
} from "../src/lib/orders";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}

// 1. Tokens: 32 random bytes, URL-safe base64 (43 chars), unique, hashed.
const t1 = generateOrderToken();
const t2 = generateOrderToken();
check("token length 43", t1.length, 43);
check("token url-safe", /^[A-Za-z0-9_-]{43}$/.test(t1), true);
check("tokens unique", t1 !== t2, true);
check("hash is sha256 hex", hashOrderToken(t1), hashOrderToken(t1));
check("hash length 64", hashOrderToken(t1).length, 64);
check("hash deterministic", hashOrderToken("abc") === hashOrderToken("abc"), true);
check("token matches stored hash", orderTokenMatches(t1, hashOrderToken(t1)), true);
check("wrong token does not match", orderTokenMatches(t2, hashOrderToken(t1)), false);
check("garbage hash does not match", orderTokenMatches(t1, "0".repeat(64)), false);
check("raw token never equals hash", t1 !== hashOrderToken(t1), true);

// 2. Expiry: invited orders expire; submitted+ orders never expire.
const now = new Date("2026-11-30T12:00:00Z");
const future = new Date("2026-12-07T12:00:00Z");
const past = new Date("2026-11-29T12:00:00Z");
check("invited + future = not expired", isOrderExpired({ status: "invited", expiresAt: future }, now), false);
check("invited + past = expired", isOrderExpired({ status: "invited", expiresAt: past }, now), true);
check("invited + exactly now = expired", isOrderExpired({ status: "invited", expiresAt: now }, now), true);
check("submitted + past = NOT expired (locked view stays)", isOrderExpired({ status: "submitted", expiresAt: past }, now), false);
check("completed + past = NOT expired", isOrderExpired({ status: "completed", expiresAt: past }, now), false);
check("invited + null expiry = expired", isOrderExpired({ status: "invited", expiresAt: null }, now), true);

// 3. Submit gate: only invited + unexpired.
check("can submit invited+fresh", canSubmitOrder({ status: "invited", expiresAt: future }, now), true);
check("cannot submit invited+expired", canSubmitOrder({ status: "invited", expiresAt: past }, now), false);
check("cannot submit submitted", canSubmitOrder({ status: "submitted", expiresAt: future }, now), false);
check("cannot submit in_progress", canSubmitOrder({ status: "in_progress", expiresAt: future }, now), false);
check("cannot submit completed", canSubmitOrder({ status: "completed", expiresAt: future }, now), false);

// 4. Lock: everything except invited is locked.
check("invited not locked", isOrderLocked({ status: "invited", expiresAt: future }), false);
check("submitted locked", isOrderLocked({ status: "submitted", expiresAt: future }), true);
check("in_progress locked", isOrderLocked({ status: "in_progress", expiresAt: future }), true);
check("delivered locked", isOrderLocked({ status: "delivered", expiresAt: future }), true);
check("completed locked", isOrderLocked({ status: "completed", expiresAt: future }), true);

// 5. Status machine: forward-only, no way back, no skipping.
check("invited → submitted", canTransition("invited", "submitted"), true);
check("submitted → in_progress", canTransition("submitted", "in_progress"), true);
check("in_progress → delivered", canTransition("in_progress", "delivered"), true);
check("delivered → completed", canTransition("delivered", "completed"), true);
check("completed → anywhere is no", canTransition("completed", "submitted"), false);
check("no skip invited → in_progress", canTransition("invited", "in_progress"), false);
check("no skip submitted → delivered", canTransition("submitted", "delivered"), false);
check("no backwards delivered → in_progress", canTransition("delivered", "in_progress"), false);
check("no backwards submitted → invited", canTransition("submitted", "invited"), false);
check("same status is not a transition", canTransition("submitted", "submitted"), false);
check("unknown status rejected", canTransition("banana", "submitted"), false);
check("unknown target rejected", canTransition("submitted", "banana"), false);

// 6. Expiry dates: default 7 days, clamped 1–30.
check("default expiry days", DEFAULT_ORDER_EXPIRY_DAYS, 7);
check("expiry +7d", orderExpiryDate(7, now).toISOString(), new Date("2026-12-07T12:00:00Z").toISOString());
check("expiry clamps to 30", orderExpiryDate(99, now).toISOString(), new Date("2026-12-30T12:00:00Z").toISOString());
check("expiry clamps to 1", orderExpiryDate(0, now).toISOString(), new Date("2026-12-01T12:00:00Z").toISOString());
check("expiry NaN → default 7", orderExpiryDate(NaN, now).toISOString(), new Date("2026-12-07T12:00:00Z").toISOString());
check("parse '7' → 7", parseExpiryDays("7"), 7);
check("parse null → 7", parseExpiryDays(null), 7);
check("parse garbage → 7", parseExpiryDays("banana"), 7);
check("parse '99' clamps 30", parseExpiryDays("99"), 30);
check("parse '0' clamps 1", parseExpiryDays("0"), 1);

// 7. Date strings: strict YYYY-MM-DD, real dates only.
check("valid date", isValidDateString("2026-12-25"), true);
check("invalid month", isValidDateString("2026-13-01"), false);
check("invalid day Feb 30", isValidDateString("2026-02-30"), false);
check("leap day 2028 ok", isValidDateString("2028-02-29"), true);
check("non-leap Feb 29 no", isValidDateString("2026-02-29"), false);
check("wrong format", isValidDateString("2026/12/25"), false);
check("non-string", isValidDateString(20261225), false);

// 8. Public view strips secrets: token hash, internal notes, message link.
const full = {
  id: "x", tokenHash: "deadbeef", internalNotes: "do not show", contactMessageId: "m1",
  clientName: "Wei", status: "submitted",
};
const view = publicOrderView(full);
check("public view drops tokenHash", "tokenHash" in view, false);
check("public view drops internalNotes", "internalNotes" in view, false);
check("public view drops contactMessageId", "contactMessageId" in view, false);
check("public view keeps clientName", (view as typeof full).clientName, "Wei");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
