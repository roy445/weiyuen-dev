// Typography checks (redesign v3, step 2, 2026-12-06) — samhacker.xyz type.
// Run: npx tsx scripts/typography.test.ts
//
// The type system: extra-bold grotesque display (Archivo 800–900, Noto
// Sans TC 900 for CJK headings), white, tight letter-spacing, very large;
// regular grotesque body (Inter), gray, wide line-height; faint
// wide-tracked uppercase English watermarks behind every section title;
// handwritten Caveat (white) for the hero quote and the about closing
// line; the nav wordmark is plain bold Archivo "En.DEV" since the brand
// rename (2026-12-06, v4) — no illustration, no decoration. Nav links are
// small, full uppercase, wide letter-spacing. No serif or mono as main
// type anywhere (mono survives only in admin error codes). The dark
// premium base (#0E0E11 + #FF9F1C) and the theme removal from step 1 are
// untouched — see scripts/theme.test.ts.
import { readFileSync, readdirSync } from "fs";
import { join } from "path";

let passed = 0;
let failed = 0;
function check(name: string, actual: unknown, expected?: unknown) {
  const ok = expected === undefined ? actual === true : actual === expected;
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
}
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}
const srcFiles = walk("src");
const readAll = (files: string[]) => files.map((f) => readFileSync(f, "utf8"));
const srcText = readAll(srcFiles);
const read = (f: string) => readFileSync(f, "utf8");
const layout = read("src/app/layout.tsx");
const css = read("src/app/globals.css");
const tailwind = read("tailwind.config.ts");

// 1. Fonts loaded in the root layout.
check("layout: loads Archivo 800+900", layout.includes("Archivo:wght@500;700;800;900"));
check("layout: loads Inter body", layout.includes("Inter:wght@400;500;600;700"));
check("layout: loads Noto Sans TC 900", layout.includes("Noto+Sans+TC:wght@400;500;700;900"));
check("layout: loads Caveat 600+700", layout.includes("Caveat:wght@600;700"));
check("layout: Google Fonts preconnects", layout.includes("fonts.googleapis.com") && layout.includes("fonts.gstatic.com"));

// 2. Old display/body faces are gone everywhere in src + tailwind.
check("src: no Fredoka", !srcText.some((t) => t.includes("Fredoka")));
check("src: no Nunito", !srcText.some((t) => t.includes("Nunito")));
check("tailwind: no Fredoka/Nunito", !tailwind.includes("Fredoka") && !tailwind.includes("Nunito"));

// 3. Tailwind families: Archivo display, Inter body, Caveat hand.
check("tailwind: display is Archivo", /display:\s*\["Archivo"/.test(tailwind));
check("tailwind: sans is Inter", /sans:\s*\["Inter"/.test(tailwind));
check("tailwind: hand is Caveat", /hand:\s*\["Caveat"/.test(tailwind));

// 4. Global CSS: headings white + tight, body wide line-height.
check("css: h1-h3 use Archivo", css.includes('h1, h2, h3 { font-family: "Archivo"'));
check("css: headings tight tracking -0.03em", css.includes("letter-spacing: -0.03em"));
check("css: headings warm off-white ink (v6)", css.includes("color: rgb(var(--ink)); line-height: 1.12"));
check("css: body line-height 1.8", css.includes("line-height: 1.8"));
check("css: watermark wide tracking 0.32em", css.includes("letter-spacing: 0.32em"));
check("css: watermark extra-bold", /\.watermark \{[^}]*font-weight: 800/.test(css));
check("css: .font-hand is Caveat + warm off-white ink (v6)", css.includes('.font-hand { font-family: "Caveat"') && /\.font-hand \{[^}]*color: rgb\(var\(--ink\)\)/.test(css));
check("css: .nav-link uppercase + 0.18em + small", /\.nav-link \{[^}]*text-transform: uppercase/.test(css) && css.includes("letter-spacing: 0.18em") && css.includes("font-size: 0.78rem"));

// 5. No serif or mono as main type; mono only in admin.
check("src: no font-serif", !srcText.some((t) => t.includes("font-serif")));
const monoOutsideAdmin = srcFiles.filter((f) => !f.includes("/admin/") && !f.includes("components/admin") && read(f).includes("font-mono"));
check("src: font-mono only in admin", monoOutsideAdmin.length === 0, true);

// 6. Handwritten face is actually used (it was loaded but unused before).
// Nav wordmark: brand rename 2026-12-06 (v4) — "En.DEV" in plain bold
// Archivo, NOT Caveat anymore; the font-hand assertion now lives on the
// about closing line, whose wrapper changed (StaggerHeadline, mt-6) but
// whose design intent (Caveat closing line) is unchanged.
const nav = read("src/components/Nav.tsx");
const home = read("src/app/[locale]/page.tsx");
const about = read("src/app/[locale]/about/page.tsx");
check("nav: wordmark is En.DEV in bold Archivo", nav.includes('className="font-display text-xl font-black') && nav.includes(">En.DEV<"));
check("home: hero quote (tagline) is font-hand", home.includes('className="font-hand mt-4 max-w-2xl text-4xl font-bold'));
check("about: closing line is font-hand", about.includes('className="font-hand mt-6 text-center text-4xl font-bold'));
check("about: closing line uses StaggerHeadline", about.includes('StaggerHeadline as="p" text="Think beyond. Build your ideas."'));

// 7. Nav links: small, full uppercase, wide tracking (desktop + mobile).
check("nav: desktop links use .nav-link (uppercase via CSS)", nav.includes('className={`nav-link'));
check("nav: mobile links uppercase + 0.18em", nav.includes("uppercase tracking-[0.18em]"));

// 8. Display headings: extra-bold, very large.
check("home: H1 text-5xl sm:text-8xl font-black", home.includes("text-5xl font-black") && home.includes("sm:text-8xl"));
check("home: H1 tight tracking -0.04em", home.includes("tracking-[-0.04em]"));
check("home: hero outline is font-black", home.includes('text-[16.5vw] font-black'));
const pageHead = read("src/components/PageHead.tsx");
check("PageHead: H1 font-display text-5xl sm:text-6xl font-black", pageHead.includes("font-display text-5xl font-black") && pageHead.includes("sm:text-6xl"));
check("PageHead: watermark font-black", pageHead.includes('font-black uppercase'));
const detail = read("src/app/[locale]/projects/[slug]/page.tsx");
check("detail: H1 text-5xl sm:text-6xl font-black", detail.includes("text-5xl font-black") && detail.includes("sm:text-6xl"));

// 9. Watermarks are systematic — every public page/section has one.
check("home: SectionHead watermark", home.includes('className="watermark pointer-events-none absolute -top-4'));
check("home: collaborate band is monochrome card with E. mark, no watermark (v6)", home.includes('className="font-display text-sm font-black tracking-[0.2em] text-accent">E.</p>') && !home.includes(">Collaborate</span>"));
const referral = read("src/components/ReferralSection.tsx");
check("home: referral section watermark", referral.includes(">Recommend</span>"));
check("about: PageHead watermark=About", about.includes('watermark="About"'));
check("about: skills sub-section watermark", about.includes(">Skills</span>"));
check("skills: PageHead watermark=Skills", read("src/app/[locale]/skills/page.tsx").includes('watermark="Skills"'));
check("skills: All Skills watermark", read("src/app/[locale]/skills/page.tsx").includes(">All Skills</span>"));
check("services: PageHead watermark=Services", read("src/app/[locale]/services/page.tsx").includes('watermark="Services"'));
check("contact: PageHead watermark=Contact", read("src/app/[locale]/contact/page.tsx").includes('watermark="Contact"'));
check("privacy: PageHead watermark=Privacy", read("src/app/[locale]/privacy/page.tsx").includes('watermark="Privacy"'));
check("projects: PageHead watermark=Projects", read("src/app/[locale]/projects/page.tsx").includes('watermark="Projects"'));
check("detail: header watermark=Project", detail.includes(">Project</span>"));
check("detail: every body section has a wm watermark", ["Background", "Problem", "Purpose", "Features", "My Role", "Process", "Outcome"].every((w) => detail.includes(`wm="${w}"`)));
check("detail: tech stack + related watermarks", detail.includes(">Tech Stack</span>") && detail.includes(">Related</span>"));
check("404: outline 404 is font-black", read("src/app/[locale]/not-found.tsx").includes("font-black") && read("src/app/not-found.tsx").includes("font-black"));
check("404: locale not-found tolerates undefined params (missing-slug crash fix)", read("src/app/[locale]/not-found.tsx").includes("params?: { locale: string }"));
check("404: locale not-found derives locale from x-pathname when params is undefined (else /en bad-slug 404 renders Chinese)", read("src/app/[locale]/not-found.tsx").includes('headers().get("x-pathname")') && read("src/app/[locale]/not-found.tsx").includes('isLocale(first)'));
check("404: root not-found renders in the URL locale when present (else /en unmatched 404 shows Chinese)", read("src/app/not-found.tsx").includes('headers().get("x-pathname")') && read("src/app/not-found.tsx").includes('isLocale(first)') && read("src/app/not-found.tsx").includes('locale === null ? "Page not found · 找不到這個頁面"'));
check("404: root not-found keeps bilingual fallback for locale-less URLs", read("src/app/not-found.tsx").includes('href="/zh-TW"') && read("src/app/not-found.tsx").includes('href="/en"'));

// 10. Step-1 invariants still hold (dark base, no themes).
check("css: :root paper still #0A0A0C (v6)", css.includes("--paper: 10 10 12"));
check("css: :root accent still #D9A441 (v6)", css.includes("--accent: 217 164 65"));
check("css: no [data-theme] blocks", !css.includes("[data-theme="));
check("src: no data-theme=", !srcText.some((t) => t.includes("data-theme=")));

// 11. Email templates follow the site type (Inter body / Archivo headings).
const email = read("src/lib/email.ts");
check("email: body stack is Inter", email.includes("'Inter','Noto Sans TC'"));
check("email: heading stack is Archivo", email.includes("'Archivo','Noto Sans TC'"));
check("email: no Fredoka/Nunito", !email.includes("Fredoka") && !email.includes("Nunito"));

console.log(`\ntypography: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
