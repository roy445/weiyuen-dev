// Admin-only AI import: propose a portfolio project draft from a GitHub repo.
// Server-side only. Reads the GitHub REST API with an optional fine-grained
// PAT from env GITHUB_TOKEN (Contents: read + Metadata: read). Without a
// token, only public repos work and GitHub's unauthenticated rate limit
// applies. The endpoint NEVER writes a project — it returns a PROPOSAL only.
// The admin reviews/edits it in /admin/ai-import and clicks Create Draft, which
// calls the existing POST /api/admin/projects with status draft. Nothing is
// ever auto-published. The token never leaves the server.
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { projects } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { aiImportSchema } from "@/lib/validation";
import { adminLocaleFromRequest, adminT } from "@/lib/admin-i18n";
import { eq, isNull, and } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";

// Per-admin rate limit: 10 import proposals per 10 minutes (in-memory,
// same pattern as the contact form; sufficient for a single-admin site).
const bucket = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string): boolean {
  const now = Date.now();
  const rec = bucket.get(key);
  if (rec && now > rec.resetAt) bucket.delete(key);
  const cur = bucket.get(key);
  if (!cur) { bucket.set(key, { count: 1, resetAt: now + 10 * 60_000 }); return false; }
  if (cur.count >= 10) return true;
  cur.count += 1;
  return false;
}

// dependency (lowercase, as it appears in package.json) -> portfolio tech tag
const TECH_MAP: Record<string, string> = {
  next: "Next.js", react: "React", typescript: "TypeScript",
  "tailwindcss": "Tailwind CSS", "@tailwindcss/postcss": "Tailwind CSS",
  "drizzle-orm": "Drizzle ORM", postgres: "PostgreSQL", pg: "PostgreSQL",
  stripe: "Stripe", "next-auth": "NextAuth", "@ffmpeg/ffmpeg": "FFmpeg.wasm",
  "tesseract.js": "Tesseract.js", "pdf-lib": "pdf-lib", "pdfjs-dist": "pdf.js",
  jszip: "JSZip", jspdf: "jsPDF", xlsx: "SheetJS", exifr: "exifr",
  prisma: "Prisma ORM", "@prisma/client": "Prisma ORM", redis: "Redis",
  ioredis: "Redis", openai: "OpenAI API", "@google/generative-ai": "Gemini API",
  mongoose: "MongoDB", "better-sqlite3": "SQLite", "framer-motion": "Framer Motion",
  "lucide-react": "Lucide Icons", zod: "Zod", axios: "Axios", eslint: "ESLint",
};

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "project";
}

async function gh(path: string, raw = false): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "En.DEV-AI-Import",
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(15_000) });
}

export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const locale = adminLocaleFromRequest(req);
  const t = (key: string) => adminT(locale, key);
  let admin;
  try { admin = await requireAdmin(); } catch { return NextResponse.json({ error: "Unauthorized." }, { status: 401 }); }
  if (rateLimited(admin.id)) return NextResponse.json({ error: t("ai.rateLimited") }, { status: 429 });
  const body = await req.json().catch(() => null);
  const parsed = aiImportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  const { owner, repo } = parsed.data;

  // 1) Repo metadata (this also proves the token can see the repo).
  let meta: any;
  try {
    const res = await gh(`/repos/${owner}/${repo}`);
    if (res.status === 404) {
      return NextResponse.json({ error: t("ai.notFound"), code: "NOT_FOUND" }, { status: 404 });
    }
    if (res.status === 401) {
      return NextResponse.json({ error: t("ai.badToken"), code: "BAD_TOKEN" }, { status: 401 });
    }
    if (res.status === 403) {
      const remaining = res.headers.get("x-ratelimit-remaining");
      if (remaining === "0") return NextResponse.json({ error: t("ai.githubRateLimited"), code: "RATE_LIMITED" }, { status: 429 });
      return NextResponse.json({ error: t("ai.forbidden"), code: "FORBIDDEN" }, { status: 403 });
    }
    if (!res.ok) return NextResponse.json({ error: t("ai.githubError").replace("{STATUS}", String(res.status)), code: "GITHUB_ERROR" }, { status: 502 });
    meta = await res.json();
  } catch {
    return NextResponse.json({ error: t("ai.networkError"), code: "NETWORK_ERROR" }, { status: 502 });
  }

  // 2) README excerpt (best effort — a missing README is not an error).
  let readmeExcerpt = "";
  try {
    const res = await gh(`/repos/${owner}/${repo}/readme`, true);
    if (res.ok) {
      const text = await res.text();
      readmeExcerpt = text.replace(/\r\n/g, "\n").slice(0, 2000);
    }
  } catch { /* ignore */ }

  // 3) package.json → suggested tech tags (best effort).
  const techTags: string[] = [];
  try {
    const res = await gh(`/repos/${owner}/${repo}/contents/package.json`);
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.content === "string") {
        const pkg = JSON.parse(Buffer.from(data.content, "base64").toString("utf8"));
        const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
        for (const dep of Object.keys(deps)) {
          const tag = TECH_MAP[dep.toLowerCase()];
          if (tag && !techTags.includes(tag)) techTags.push(tag);
        }
      }
    }
  } catch { /* ignore */ }

  const isPrivate = meta.private === true;
  const slug = slugify(meta.name ?? repo);
  const tagline: string = typeof meta.description === "string" ? meta.description : "";
  const homepage: string = typeof meta.homepage === "string" && meta.homepage.startsWith("http") ? meta.homepage : "";
  const category = /ai|gpt|llm|chat|openai|gemini/i.test(`${meta.name ?? ""} ${tagline}`) ? "ai" : "web";

  // 4) Duplicate check (best effort — if the DB is unreachable, say so).
  let duplicates: { slugExists: boolean; githubExists: boolean; checked: boolean } = { slugExists: false, githubExists: false, checked: false };
  try {
    const db = getDb();
    const [bySlug] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.slug, slug), isNull(projects.deletedAt))).limit(1);
    let byGithub = null;
    if (!isPrivate) {
      [byGithub] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.githubUrl, meta.html_url), isNull(projects.deletedAt))).limit(1);
    }
    duplicates = { slugExists: !!bySlug, githubExists: !!byGithub, checked: true };
  } catch { /* DB down — proposal still returned, duplicates unchecked */ }

  await logActivity(admin.id, "ai_import_proposal", "project", `${owner}/${repo}`, slug);
  return NextResponse.json({
    ok: true,
    proposal: {
      name: meta.name ?? repo,
      slug,
      tagline,
      categorySlug: category,
      techTags,
      demoUrl: homepage,
      // A private repo link would 404 for visitors: default it to empty and
      // warn the admin instead of publishing a dead link.
      githubUrl: isPrivate ? "" : (meta.html_url ?? ""),
      isPrivate,
      privateWarning: isPrivate ? t("ai.privateWarning") : null,
      readmeExcerpt,
      language: meta.language ?? null,
      updatedAt: meta.updated_at ?? null,
      duplicates,
    },
  });
}
