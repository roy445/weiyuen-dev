import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { projects, projectTranslations, projectCategories, projectTags, projectTagRelations, projectImages } from "@/lib/db/schema";
import { requireAdmin, logActivity } from "@/lib/auth";
import { projectSchema, projectUpdateSchema } from "@/lib/validation";
import { logAdminError } from "@/lib/error-log";
import { eq, desc, isNull, and } from "drizzle-orm";
import { adminGateResponse } from "@/lib/admin-gate";
export const dynamic = "force-dynamic";
const ROUTE = "/api/admin/projects";
async function guard() { try { return await requireAdmin(); } catch { return null; } }
export async function GET() { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard(); if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const rows = await getDb().select().from(projects).where(isNull(projects.deletedAt)).orderBy(desc(projects.createdAt));
  return NextResponse.json({ projects: rows });
}
export async function POST(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard(); if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const d = parsed.data; const db = getDb();
  try {
    const [p] = await db.insert(projects).values({ slug: d.slug, status: d.status, featured: d.featured ?? false, showOnHome: d.showOnHome ?? false, isPublicWhenInDevelopment: d.isPublicWhenInDevelopment ?? false, demoUrl: d.demoUrl || null, demoStatus: d.demoStatus ?? "online", demoStatusMessageZh: d.demoStatusMessageZh || null, demoStatusMessageEn: d.demoStatusMessageEn || null, githubUrl: d.githubUrl || null, videoUrl: d.videoUrl || null, techStack: d.techStack ?? [], publishedAt: d.status === "published" ? new Date() : null }).returning();
    await db.insert(projectTranslations).values({ projectId: p.id, locale: "zh-TW", title: d.titleZh, summary: d.summaryZh || null });
    if (d.titleEn) await db.insert(projectTranslations).values({ projectId: p.id, locale: "en", title: d.titleEn, summary: d.summaryEn || null });
    await logActivity(admin.id, "project_create", "project", p.id, d.slug);
    return NextResponse.json({ ok: true, id: p.id }, { status: 201 });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not create project (slug may already exist).", code: "E_DB_500" }, { status: 500 });
  }
}
export async function PATCH(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard(); if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = projectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    await logAdminError({ code: "E_VALIDATION_400", detail: { route: ROUTE, status: 400, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input.", code: "E_VALIDATION_400" }, { status: 400 });
  }
  const d = parsed.data; const db = getDb();
  try {
    const [existing] = await db.select().from(projects).where(and(eq(projects.id, d.id), isNull(projects.deletedAt))).limit(1);
    if (!existing) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    // Slug change must not collide with another live project.
    if (d.slug && d.slug !== existing.slug) {
      const [clash] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.slug, d.slug), isNull(projects.deletedAt))).limit(1);
      if (clash) return NextResponse.json({ error: "Slug already exists." }, { status: 409 });
    }
    // Category slug → id ("" clears the category).
    let categoryId: string | null | undefined;
    if (d.categorySlug !== undefined) {
      if (!d.categorySlug) categoryId = null;
      else {
        const [cat] = await db.select({ id: projectCategories.id }).from(projectCategories).where(eq(projectCategories.slug, d.categorySlug)).limit(1);
        if (!cat) return NextResponse.json({ error: "Category not found." }, { status: 400 });
        categoryId = cat.id;
      }
    }
    // Status is used verbatim: editing a Draft keeps it a Draft unless the
    // admin deliberately changes the status field. publishedAt is only set
    // on the first transition to published, never cleared by an edit.
    const patch: Partial<typeof projects.$inferInsert> = { updatedAt: new Date() };
    if (d.slug !== undefined) patch.slug = d.slug;
    if (d.status !== undefined) patch.status = d.status;
    if (categoryId !== undefined) patch.categoryId = categoryId;
    if (d.featured !== undefined) patch.featured = d.featured;
    if (d.showOnHome !== undefined) patch.showOnHome = d.showOnHome;
    if (d.isPublicWhenInDevelopment !== undefined) patch.isPublicWhenInDevelopment = d.isPublicWhenInDevelopment;
    if (d.sortOrder !== undefined) patch.sortOrder = d.sortOrder;
    if (d.coverImageUrl !== undefined) patch.coverImageUrl = d.coverImageUrl || null;
    if (d.demoUrl !== undefined) patch.demoUrl = d.demoUrl || null;
    // Per-project demo-link status: validated by Zod (enum) above; editing
    // it never changes the project's publish status (draft safety).
    if (d.demoStatus !== undefined) patch.demoStatus = d.demoStatus;
    if (d.demoStatusMessageZh !== undefined) patch.demoStatusMessageZh = d.demoStatusMessageZh || null;
    if (d.demoStatusMessageEn !== undefined) patch.demoStatusMessageEn = d.demoStatusMessageEn || null;
    if (d.githubUrl !== undefined) patch.githubUrl = d.githubUrl || null;
    if (d.videoUrl !== undefined) patch.videoUrl = d.videoUrl || null;
    if (d.techStack !== undefined) patch.techStack = d.techStack;
    if (d.seoTitle !== undefined) patch.seoTitle = d.seoTitle || null;
    if (d.seoDescription !== undefined) patch.seoDescription = d.seoDescription || null;
    if (d.status === "published" && !existing.publishedAt) patch.publishedAt = new Date();
    await db.update(projects).set(patch).where(eq(projects.id, d.id));
    // Translations (zh-TW / en): upsert only the locales/fields provided.
    // A new locale row is created only when its title is provided.
    const trFields = [
      { locale: "zh-TW", title: d.titleZh, subtitle: d.subtitleZh, summary: d.summaryZh, background: d.backgroundZh, problem: d.problemZh, purpose: d.purposeZh, features: d.featuresZh, myRole: d.myRoleZh, process: d.processZh, outcome: d.outcomeZh },
      { locale: "en", title: d.titleEn, subtitle: d.subtitleEn, summary: d.summaryEn, background: d.backgroundEn, problem: d.problemEn, purpose: d.purposeEn, features: d.featuresEn, myRole: d.myRoleEn, process: d.processEn, outcome: d.outcomeEn },
    ] as const;
    for (const t of trFields) {
      const provided: Record<string, string | null> = {};
      (Object.keys(t) as (keyof typeof t)[]).forEach((k) => {
        if (k === "locale") return;
        const v = t[k];
        if (v !== undefined) provided[k] = v || null;
      });
      if (Object.keys(provided).length === 0) continue;
      const [row] = await db.select({ id: projectTranslations.id }).from(projectTranslations).where(and(eq(projectTranslations.projectId, d.id), eq(projectTranslations.locale, t.locale))).limit(1);
      if (row) {
        await db.update(projectTranslations).set({ ...provided, updatedAt: new Date() }).where(eq(projectTranslations.id, row.id));
      } else if (t.title) {
        await db.insert(projectTranslations).values({ projectId: d.id, locale: t.locale, title: t.title, ...provided });
      }
    }
    // Tags (project_tags + relations): replace the whole set when provided.
    if (d.tags !== undefined) {
      const tagIds: string[] = [];
      for (const raw of d.tags) {
        const name = raw.trim(); if (!name) continue;
        const slug = name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/-+/g, "-") || "tag";
        const [tag] = await db.insert(projectTags).values({ slug, name }).onConflictDoNothing().returning({ id: projectTags.id });
        const id = tag?.id ?? (await db.select({ id: projectTags.id }).from(projectTags).where(eq(projectTags.slug, slug)).limit(1))[0]?.id;
        if (id) tagIds.push(id);
      }
      await db.delete(projectTagRelations).where(eq(projectTagRelations.projectId, d.id));
      for (const tagId of [...new Set(tagIds)]) {
        await db.insert(projectTagRelations).values({ projectId: d.id, tagId }).onConflictDoNothing();
      }
    }
    // Gallery images: replace the whole ordered set when provided.
    if (d.images !== undefined) {
      await db.delete(projectImages).where(eq(projectImages.projectId, d.id));
      for (let i = 0; i < d.images.length; i++) {
        await db.insert(projectImages).values({ projectId: d.id, url: d.images[i].url, altText: d.images[i].altText || null, sortOrder: i });
      }
    }
    await logActivity(admin.id, "project_update", "project", d.id, d.slug ?? existing.slug);
    const [updated] = await db.select({ slug: projects.slug, status: projects.status }).from(projects).where(eq(projects.id, d.id)).limit(1);
    return NextResponse.json({ ok: true, id: d.id, slug: updated?.slug, status: updated?.status });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not update project.", code: "E_DB_500" }, { status: 500 });
  }
}
export async function DELETE(req: NextRequest) { const gate = adminGateResponse(); if (gate) return gate;
  const admin = await guard(); if (!admin) return NextResponse.json({ error: "Unauthorized.", code: "E_AUTH_401" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id.", code: "E_VALIDATION_400" }, { status: 400 });
  try {
    // Soft delete — archived/restorable, never hard-deleted by accident.
    await getDb().update(projects).set({ deletedAt: new Date(), status: "archived" }).where(eq(projects.id, id));
    await logActivity(admin.id, "project_delete", "project", id);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    await logAdminError({ code: "E_DB_500", detail: { route: ROUTE, status: 500, origin: req.headers.get("origin") ? "present" : "absent" }, adminId: admin.id });
    return NextResponse.json({ error: "Could not delete project.", code: "E_DB_500" }, { status: 500 });
  }
}
