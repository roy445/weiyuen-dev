// Brand rename checks (2026-12-06, redesign v4): the site is En.DEV.
// Display name is "En.DEV" everywhere it appears as the brand, in both
// locales. The old "WEIYUEN.DEV" must not appear anywhere in src/ — the
// only allowed "WEIYUEN" strings in the repo are verbatim historical
// quotes (festival.test.ts, TESTING.md) and the absence-assertions in
// keyboard/motion-cards tests. Domain (weiyuen-dev.onrender.com), repo
// name (roy445/weiyuen-dev), contact email and URLs are NOT brand
// strings and are intentionally unchanged.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean) {
  if (ok) { passed++; } else { failed++; console.log(`FAIL: ${name}`); }
}

const ROOT = join(import.meta.dirname, "..");
function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (e === "node_modules" || e === ".next") continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|css|mjs|json|svg)$/.test(e)) out.push(p);
  }
  return out;
}

const srcFiles = walk(join(ROOT, "src"));
const srcHits = srcFiles.filter((f) => readFileSync(f, "utf8").includes("WEIYUEN"));
check("no WEIYUEN anywhere in src/", srcHits.length === 0);

const layout = readFileSync(join(ROOT, "src/app/layout.tsx"), "utf8");
check("metadata title is En.DEV", layout.includes('title: "En.DEV — Student Independent Developer"'));
// Favicon cache-bust (redesign v5, 2026-12-06): browsers cache the old fox
// favicon aggressively, so the icon href carries ?v=2 to force a refetch.
check("favicon icon href is versioned (?v=2)", layout.includes('icon: "/favicon.svg?v=2"'));
const i18n = readFileSync(join(ROOT, "src/lib/i18n.ts"), "utf8");
check("i18n seoTitle zh is En.DEV", i18n.includes('"En.DEV — 學生獨立開發者"'));
check("i18n seoTitle en is En.DEV", i18n.includes('"En.DEV — Student Independent Developer"'));
const seed = readFileSync(join(ROOT, "scripts/seed.ts"), "utf8");
check("seed site_name is En.DEV", seed.includes('{ key: "site_name", value: "En.DEV" }'));
check("seed seo_title is En.DEV", seed.includes('"En.DEV — Student Independent Developer"'));
const favicon = readFileSync(join(ROOT, "public/favicon.svg"), "utf8");
check("favicon is the E. mark", favicon.includes(">E.</text>") && !favicon.includes(">W.</text>"));
check("favicon aria-label is En.DEV", favicon.includes('aria-label="En.DEV"'));
const footer = readFileSync(join(ROOT, "src/components/Footer.tsx"), "utf8");
check("footer wordmark is En.DEV in bold Archivo", footer.includes("font-display") && footer.includes("En.DEV") && !footer.includes("WEIYUEN"));
const nav = readFileSync(join(ROOT, "src/components/Nav.tsx"), "utf8");
check("nav wordmark is En.DEV", nav.includes(">En.DEV<") && !nav.includes("WEIYUEN"));
const email = readFileSync(join(ROOT, "src/lib/email.ts"), "utf8");
check("order emails use En.DEV", email.includes("En.DEV") && !email.includes("WEIYUEN.DEV"));
// Monogram (redesign v5 fix, 2026-12-06): the old "W." (WEIYUEN) mark
// survived the v4 rename in the maintenance page, the referral section
// and every empty state. The mark is "E." now, matching the favicon,
// nav, footer and CircularBadge centre.
const monogramFiles = [
  "src/app/[locale]/layout.tsx",
  "src/components/ReferralSection.tsx",
  "src/components/EmptyNote.tsx",
];
for (const f of monogramFiles) {
  const src = readFileSync(join(ROOT, f), "utf8");
  check(`${f} uses the E. mark, no W. mark`, src.includes(">E.</span>") && !src.includes(">W.</span>"));
}

console.log(`brand: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
