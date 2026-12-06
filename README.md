# En.DEV

Student Independent Developer — **Building Ideas Into Real Products.**

A real, deployable personal developer brand site: public bilingual (zh-TW / en) portfolio + admin CMS, PostgreSQL + Drizzle, Argon2id admin login. No fake data — empty states are real empty states.

**Design (2026-11-29, Wei's override): cute style （可愛風格）** — soft warm cream background (`#FFF9F4`), warm brown-gray text, pastel accents (soft rose pink, sky blue, mint, butter), pill-shaped badges, big rounded corners, soft shadows. No purple gradients, no heavy glassmorphism, no full-screen glow, no dark theme. Framer Motion throughout with springy, gentle-bouncy motion (staggered hero, scroll-reveal sections, card hover lift + image zoom, scroll-aware nav, animated dashboard numbers, skeleton loading states, tap squish on hero buttons), all respecting `prefers-reduced-motion`.

## Stack

- Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS + Framer Motion + Lucide
- PostgreSQL + Drizzle ORM (only ORM — no Prisma)
- Auth: Argon2id (`@node-rs/argon2`), server-side sessions in `admin_sessions`, HttpOnly Secure SameSite cookie, login rate limiting (3 failed attempts / 30 min lockout), TOTP two-factor authentication (authenticator app + single-use backup codes, forced enrolment), no public registration, no default admin password. The admin lives on the public site behind a hidden login URL (`ADMIN_LOGIN_PATH`, see DEPLOY.md §0.3a) — there is no public link to it and no login page at any fixed path.
- Storage: pluggable adapter (`STORAGE_DRIVER=local` for dev, `s3` for production) with MIME + magic-byte validation, 5 MB limit, random filenames
- Validation: Zod everywhere; errors never leak DB stack traces

## Quick start (Windows PowerShell)

```powershell
Copy-Item .env.example .env.local
# Edit .env.local: set DATABASE_URL (Supabase — see DEPLOY.md), ADMIN_SETUP_TOKEN, NEXT_IMAGE_HOSTS (R2 public host, if using S3 storage)
npm install
npm run db:generate   # generate migrations from the Drizzle schema
npm run db:migrate    # apply migrations to DATABASE_URL
npm run seed          # categories + site settings + 2 published projects (StudyNova AI, FLUXKIT) + 4 draft directions + 51 skills
npm run dev           # http://localhost:3000
```

## Admin setup (one-time)

1. In `.env.local` set `ADMIN_SETUP_TOKEN` (long random token), plus `ADMIN_EMAIL` / `ADMIN_PASSWORD` for your own records (the init call takes them in the request body — do not commit them).
2. After migrate + seed:
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/init -ContentType 'application/json' -Body '{"token":"<ADMIN_SETUP_TOKEN>","email":"<ADMIN_EMAIL>","password":"<12+ chars>"}'
```
3. The init endpoint is **permanently disabled once any admin exists**. Log in at `https://<your domain>/<ADMIN_LOGIN_PATH>` (the long random path in `ADMIN_LOGIN_PATH`, set in Render env — never committed; see DEPLOY.md §0.3a) → `/admin`. Password first; if TOTP is enabled, a 6-digit authenticator code (or a backup code) is required as the second step. After the first login with TOTP off, the admin is forced to `/admin/totp-setup` to enrol (scan the QR code, verify a code, save the 10 backup codes shown once). The public site has no admin link, and `/admin/login`, `/login` and `/api/auth/login` return 404; unauthenticated `/admin` returns 404 (never a redirect, so the login URL never leaks).

## Project structure

```
src/
  app/[locale]/        public site: home, about, projects, projects/[slug], skills, services, contact, privacy
  app/admin/           CMS: dashboard, projects, about, skills, services, messages, media, analytics, seo, settings, security, totp-setup
  app/api/             contact, analytics/event, auth/{logout,init}, api/<ADMIN_LOGIN_PATH>/{login,totp}, admin/{projects,messages,media,settings,skills,services,change-password,ai-import,totp}
  app/sitemap.ts robots.ts   sitemap lists published projects only
  components/          Nav, Footer, ProjectCard, ContactForm, AnalyticsTracker, admin forms
  lib/                 db/schema.ts, db/index.ts, auth.ts, storage.ts, validation.ts, i18n.ts, public-data.ts, utils.ts
  middleware.ts        locale redirect + x-pathname for the admin layout guard
drizzle/               generated migrations (run npm run db:generate)
scripts/seed.ts        seed — see header comment for exactly what it seeds
```

## Data truth rules

- The 6 named project directions are seeded as **Drafts** until Wei confirms status and links — StudyNova AI was published 2026-12-05 and FLUXKIT was published 2026-12-06; JoinJoy, Voxline, Dear Future Me, and HAIRIPOTER remain drafts. FLUXKIT's content was verified from Wei's private repo `roy445/FLUXKIT` (README + package.json + src tree, read 2026-11-29; tool count + AI modes re-verified 2026-12-06): an all-in-one file & media studio (66 tools, membership/credits/admin, Basic/Pro modes), Next.js 16 + TypeScript + Tailwind 4, PostgreSQL + Drizzle, NextAuth, Stripe. Its demo URL is https://fluxkit.onrender.com (provided by Wei; Render free tier, demo status `online` at Wei's call 2026-12-06 — the site is running normally now). Its GitHub link stays empty because the repo is private — a public link would 404 for visitors. No demo/admin account passwords from that repo are copied anywhere. Honest wording: FLUXKIT's image upscale/repair offer **both a local-algorithm mode and an AI mode** (server-side AI image edit/generate added 2026-11-30; the AI mode redraws details, so details are AI-generated, not a lossless restoration) — the portfolio copy says exactly that, with no model or provider names; the live FLUXKIT site's own "AI 4K" marketing copy belongs to the FLUXKIT repo, not this one, and is not repeated here. FLUXKIT's cover image is a real screenshot of the FLUXKIT homepage (1200×630, Wei uploaded the JPG to GitHub at `public/fluxkit-cover.jpg` 2026-12-06, `coverImageUrl` wired the same day); the live SQL runs after the Render deploy.
- Skills have no invented proficiency percentages — labels only: 實際使用中 / 持續學習 / 曾於專案使用 / 規劃與研究 (`planned` — explored/planned only, e.g. Prisma, Redis; see `skill_level` enum, migration `drizzle/0002_lucky_pepper_potts.sql`). The 51 seeded skills are Wei's own record (2026-11-29). Skill names that are Chinese have an English name too (`skills.name_en`, migration `drizzle/0003_petite_karen_page.sql`, seeded + backfilled by `npm run seed`, editable in **Admin → Skills**) so the English site never renders a Chinese skill name.
- Public contact email is seeded in `site_settings.contact_email` (Wei provided it) and is editable in **Admin → Settings**. The frontend reads it from the database; it is not hard-coded in page code. GitHub URL is left empty until confirmed.
- Analytics are first-party and anonymous (no third-party tracker, no fingerprinting); same visitor + path is deduped within 30 minutes.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `npm run build` / `npm start` | dev / production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` / `db:migrate` / `db:push` / `db:studio` | Drizzle migrations |
| `npm run seed` | seed defaults + 5 draft projects |

## AI Import (admin-only, never auto-publishes)

**Admin → AI Import** reads a GitHub repo and proposes a project draft: open the page, enter `owner` / `repo`, review the proposal (name, slug, tagline, category, tech tags from `package.json`, demo URL from the repo homepage, README excerpt), edit anything, then click 建立草稿. The draft is created via the existing `POST /api/admin/projects` with status `draft` — nothing is ever published by this flow.

- Server-side only: `POST /api/admin/ai-import` (`requireAdmin`, Zod validation, 10 requests / 10 min per admin, activity log). It calls the GitHub REST API with `GITHUB_TOKEN` when set (fine-grained PAT, Contents: Read-only + Metadata: Read-only — see `.env.example`). Without a token only public repos work. The token never reaches the frontend.
- Private repos: the proposal warns the admin and leaves the GitHub link empty (a public link would 404 for visitors); the demo URL comes from the repo homepage only when set. Duplicate slug / GitHub URL is flagged before creating.
- Errors are explicit: 404 → repo 不存在或無權限； private repo without a usable token → PAT requirement; rate-limited → wait. See TESTING.md #22 and DEPLOY.md §10.

## Site status (manual switch)

Render / Supabase free tiers have usage limits and cold starts, so the owner can change what visitors see without touching code or redeploying: **Admin → Settings → 網站狀態**. Stored in `site_settings` (`site_status`, `status_message_zh`, `status_message_en`; seeded default `online`).

| Status | What visitors see |
|---|---|
| `online` 正常運作 | Normal site. |
| `warming` 暖機中 | Slim banner on every public page ("服務正在暖機中…"), site otherwise normal. Use while Render/Supabase wakes from cold start. |
| `maintenance` 維護中 | Public routes show a maintenance notice page with your custom message + public contact email. |
| `offline` 暫時離線 | Public routes show a temporarily-offline notice page. |

The site status never gates `/admin`, `/api/*`, `/sitemap.xml`, `/robots.txt`, so a status change can never lock the admin out. (The admin is on the public site behind the hidden login URL + TOTP 2FA — see DEPLOY.md §0.3a; there is no public admin link and unauthenticated `/admin` returns 404.) Status is read with a 60-second in-memory cache; if the DB is unreachable the site falls back to `online`. See TESTING.md #20 and DEPLOY.md §8.

## Per-project demo-link status (separate from the site-wide status above)

Each project's demo site runs on free-tier hosts, goes cold/sleep, and needs time to warm up when first opened — so each project has its own link status, stored on the `projects` table (`demo_status`, `demo_status_message_zh`, `demo_status_message_en`; seeded default `online`; migration `drizzle/0001_condemned_punisher.sql`). Set it in **Admin → Projects → 編輯 → 作品連結狀態** (or when creating a project):

| Demo status | What visitors see (only when the project has a demo URL) |
|---|---|
| `online` 正常 | Normal Demo button. |
| `cooling` 冷卻中 | Badge + note "這個作品放在免費主機上，第一次點開可能要等一下下暖機。" (or your custom message); link still clickable. |
| `waking` 喚醒中 | Badge + note that the demo is waking up; link still clickable. |
| `offline` 暫時離線 | Demo button disabled/greyed with your message + a link to Contact. |

Projects without a demo URL show no demo-status badge. Editing the demo status never publishes a Draft. See TESTING.md #21 and DEPLOY.md §9.

## Brand mascot — 阿狐 (A-Hu)

The site's IP mascot is **阿狐 (A-Hu)**: 一隻愛寫程式的小狐狸 — a round, cheerful little fox who loves to code (warm yellow-orange body `#FF9F1C`, tall pointy ears with cream inner ears, cream belly and cheeks, small friendly eyes, small warm orange scarf, bushy tail with a cream tip, tiny laptop with `</>` in the coding variant). It replaced 阿橘 (a little orange) on 2026-12-01, when Wei approved the new fox three-view sheet; the old 阿橘 sheets stay as archive in the goal workspace and are never edited.

- **Art:** 16 polished PNG illustrations in `public/mascot/aju-*.png` (poses `hero` / `coding` / `sleep` / `cheer`; the seasonal `-christmas` / `-halloween` / `-premium` variants still exist as files but are no longer selected — the theme system was removed 2026-12-06, so the base look is always used), rendered with a plain `<img>` by `src/components/Mascot.tsx` (variants: `wave`, `coding`, `sleeping`, `happy`, `thinking`, `pointing`, `celebrating`, `peeking`; no next/image, no new dependencies), plus a simplified face as `public/favicon.svg` (wired in `src/app/layout.tsx`). Animated with layered CSS keyframes ported from the DEMO (`src/app/globals.css`: float, blink, wave, typing, breathing, cheer, click pop with sparkles, drifting Z's; click 阿狐 for a happy pop); all motion respects `prefers-reduced-motion`. The image-free CSS 3D version (`.aju-*`) was replaced by these PNGs on 2026-12-01.
- **Pet widget:** 阿狐 also lives as a fixed bottom-right pet on every public page (`src/components/PetWidget.tsx`, mounted in `src/app/[locale]/layout.tsx`). It idles, waves, and its speech bubble rotates lines introducing Wei (Full-Stack & AI Developer, student independent developer, "Building Ideas Into Real Products") and recommending real site sections and real visible projects only — drafts are never recommended. Clicking 阿狐 celebrates and shows the next line; a minimize button collapses it to a small peeking 阿狐 (remembered in localStorage). Mobile-friendly and dismissible.
- **Where it appears:** hero (waving, next to the tagline), footer, empty states (no published projects, no contact messages yet), admin dashboard welcome (coding variant), contact success screen, and the maintenance / offline notice pages (sleeping variant).
- **Tied to demo status:** on a project card / detail page whose demo status is `cooling` or `waking`, a small sleeping 阿狐 appears next to the status badge — the link is warming up, so is he.
- **Renaming / replacing:** change `MASCOT_NAME` / `MASCOT_NAME_EN` in `src/lib/mascot.ts` (captions using the name live in the hero, footer and admin dashboard; keep the constants in that plain server-safe module, never in the client component — see the `[object Object]` lesson in TESTING.md) and replace the PNG files in `public/mascot/` plus `src/components/Mascot.tsx` and `public/favicon.svg`.

## Bilingual (zh-TW / en) — English means 100% English

- The public site is fully bilingual (`/zh-TW/...` and `/en/...`). **When the locale is English, every public page renders zero Chinese/CJK characters**: nav (the switcher shows ASCII `EN` / `ZH` labels), hero, About, Projects, Skills, Services, Contact, Privacy, footer, empty states, validation and API error messages, metadata/SEO (`<html lang="en">`, per-locale title/description), and the mascot's accessible name (`A-Hu` instead of `阿狐`).
- The rule is enforced in code, not just in copy: per-locale content lookups never fall back across languages — a missing English translation renders empty (or the default English text), never Chinese. That covers skill names/descriptions (`skills.name_en` + `description_en`), project translations, services, About settings (`value_en`), the privacy policy (`privacy_policy` valueZh/valueEn), and demo-status custom messages. See TESTING.md #23.
- The admin UI is bilingual too: it follows the `admin-locale` cookie (set by the public language switcher, or the EN/ZH toggle in the admin sidebar) — `src/lib/admin-i18n.ts`. Default is zh-TW.

## Security

See [SECURITY.md](SECURITY.md) — penetration-test report (2026-11-29): static audit + dynamic probing, findings P-01–P-14 with fixes and retest results. Honest limit: no live Postgres / production here, so live-DB items are marked NEEDS-LIVE-PROD and must be re-run after deployment.

## Testing

See [TESTING.md](TESTING.md) — 22 acceptance tests mapped to BUILD-VERIFIED / CODE-REVIEWED / DYNAMIC-VERIFIED / NEEDS-LIVE-DB / NEEDS-S3 / NEEDS-GITHUB-TOKEN. Live-DB tests require a real Postgres (local or Supabase); they were **not** run in the build VM, which has no Postgres server.

## Deploy

See [DEPLOY.md](DEPLOY.md) for Render + Supabase deployment (Vercel + Neon is the documented alternative), env checklist, and backup/restore.
