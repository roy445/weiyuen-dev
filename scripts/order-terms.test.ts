// Order terms checks — the 5 final conditions Wei approved on 2026-11-30.
// Run: npx tsx scripts/order-terms.test.ts
// Verifies: exact approved wording in both locales, rendered OrderTerms
// component (zh + en) shows all 5 conditions + the 2 kept principles,
// invite-email terms builders (HTML + text), en has zero CJK characters,
// no "[object Object]", and no price/amount characters anywhere in the terms.
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import * as React from "react";
// The repo compiles JSX with the automatic runtime (Next.js), but under
// tsx the component files fall back to the classic runtime, which expects
// a `React` global at render time. Provide it here (test-only).
(globalThis as unknown as { React: typeof React }).React = React;
import { t, ORDER_TERM_KEYS, type Locale } from "../src/lib/i18n";
import OrderTerms from "../src/components/OrderTerms";
import { orderTermsHtml, orderTermsText } from "../src/lib/email";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function has(hay: string, needle: string, name: string) {
  check(name, hay.includes(needle), true);
}
const cjk = (s: string) => (s.match(/[\u4E00-\u9FFF]/g) || []).length;

// Approved wording, verbatim (zh-TW / en).
const APPROVED: Record<Locale, string[]> = {
  "zh-TW": [
    "付款於作品完成並交付後才收取；表單與信件不出現任何金額。",
    "免費修改限 2 回合，且限於訂單上已約定的範圍內。",
    "修改需求須於交付後 7 天內提出，逾期視為驗收完成。",
    "超出原定範圍的新需求，視為新訂單另行約定。",
    "因客戶提供資料錯誤或缺漏造成的重做，不計入免費修改。",
  ],
  en: [
    "Payment is collected only after the work is completed and delivered; no amounts appear in forms or emails.",
    "Free revisions are limited to 2 rounds, within the scope agreed in the order.",
    "Revision requests must be made within 7 days after delivery; after that the work is considered accepted.",
    "New requests beyond the agreed scope are treated as a new order.",
    "Rework caused by wrong or missing information from the client does not count as free revision.",
  ],
};

// 1. Dictionary keys exist and match the approved wording exactly.
for (const locale of ["zh-TW", "en"] as const) {
  APPROVED[locale].forEach((want, i) => {
    check(`dict ${locale} ${ORDER_TERM_KEYS[i]}`, t(locale, ORDER_TERM_KEYS[i]), want);
  });
}

// 2. The two principles are kept unchanged.
check("principle zh pay", t("zh-TW", "orderTermsPay"), "付款於作品完成並交付後才收取。");
check("principle en pay", t("en", "orderTermsPay"), "Payment is collected only after the work is delivered.");
check("principle zh revise", t("zh-TW", "orderTermsRevise"), "若不滿意可以修改，但修改有條件限制（修改範圍與次數等細節會在確認合作時說明）。");
check("principle en revise", t("en", "orderTermsRevise"), "If you are not satisfied, revisions are possible, but with conditions (the scope and number of revisions will be agreed when we confirm the work).");

// 3. Rendered OrderTerms component, both locales.
for (const locale of ["zh-TW", "en"] as const) {
  const html = renderToStaticMarkup(createElement(OrderTerms, { locale }));
  check(`rendered ${locale} no [object Object]`, html.includes("[object Object]"), false);
  if (locale === "en") check("rendered en CJK=0", cjk(html), 0);
  for (const want of APPROVED[locale]) has(html, want, `rendered ${locale} has condition`);
  has(html, t(locale, "orderTermsPay"), `rendered ${locale} has pay principle`);
  has(html, t(locale, "orderTermsRevise"), `rendered ${locale} has revise principle`);
  check(`rendered ${locale} has 5 list items`, (html.match(/<li>/g) || []).length, 7);
}

// 4. Invite-email terms builders (HTML + plain text), both locales.
for (const locale of ["zh-TW", "en"] as const) {
  const html = orderTermsHtml(locale);
  const text = orderTermsText(locale);
  check(`email html ${locale} no [object Object]`, html.includes("[object Object]"), false);
  if (locale === "en") {
    check("email html en CJK=0", cjk(html), 0);
    check("email text en CJK=0", cjk(text), 0);
  }
  for (const want of APPROVED[locale]) {
    has(html, want, `email html ${locale} has condition`);
    has(text, want, `email text ${locale} has condition`);
  }
  check(`email text ${locale} has 5 numbered lines`, (text.match(/^[1-5]\. /gm) || []).length, 5);
}

// 5. No price/amount characters in any term, either locale.
for (const locale of ["zh-TW", "en"] as const) {
  const all = APPROVED[locale].join(" ");
  check(`terms ${locale} no $`, all.includes("$"), false);
  check(`terms ${locale} no NT$`, all.includes("NT$"), false);
  check(`terms ${locale} no 元`, all.includes("元"), false);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
