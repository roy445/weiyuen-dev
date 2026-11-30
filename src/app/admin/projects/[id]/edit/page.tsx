import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { projects, projectTranslations, projectCategories, projectTags, projectTagRelations, projectImages } from "@/lib/db/schema";
import { eq, asc, isNull, and } from "drizzle-orm";
import ProjectEditForm, { type ProjectEditInitial } from "@/components/admin/ProjectEditForm";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";

export default async function AdminProjectEdit({ params }: { params: { id: string } }) {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let project: typeof projects.$inferSelect | null = null;
  let translations: (typeof projectTranslations.$inferSelect)[] = [];
  let categories: { slug: string; nameZh: string }[] = [];
  let tagNames: string[] = [];
  let images: { url: string; altText: string | null }[] = [];
  try {
    const db = getDb();
    const [p] = await db.select().from(projects).where(and(eq(projects.id, params.id), isNull(projects.deletedAt))).limit(1);
    project = p ?? null;
    if (project) {
      translations = await db.select().from(projectTranslations).where(eq(projectTranslations.projectId, project.id));
      categories = await db.select({ slug: projectCategories.slug, nameZh: projectCategories.nameZh }).from(projectCategories).orderBy(asc(projectCategories.sortOrder));
      const tagRows = await db.select({ name: projectTags.name }).from(projectTagRelations)
        .innerJoin(projectTags, eq(projectTags.id, projectTagRelations.tagId))
        .where(eq(projectTagRelations.projectId, project.id));
      tagNames = tagRows.map((r) => r.name);
      images = await db.select({ url: projectImages.url, altText: projectImages.altText }).from(projectImages)
        .where(eq(projectImages.projectId, project.id)).orderBy(asc(projectImages.sortOrder));
    }
  } catch {
    return (
      <div>
        <h1 className="text-2xl font-bold">{t("editProject.title")}</h1>
        <p className="mt-2 text-sm text-muted">{t("editProject.dbError")}</p>
        <Link href="/admin/projects" className="mt-4 inline-block text-sm text-accent underline">{t("editProject.back")}</Link>
      </div>
    );
  }
  if (!project) notFound();
  const tr = (locale: string) => translations.find((t) => t.locale === locale);
  const zh = tr("zh-TW");
  const en = tr("en");
  const pick = (t: typeof zh, key: "title" | "subtitle" | "summary" | "background" | "problem" | "purpose" | "features" | "myRole" | "process" | "outcome") => t?.[key] ?? "";
  const initial: ProjectEditInitial = {
    id: project.id,
    slug: project.slug,
    status: project.status,
    categorySlug: "",
    sortOrder: project.sortOrder,
    featured: project.featured,
    showOnHome: project.showOnHome,
    isPublicWhenInDevelopment: project.isPublicWhenInDevelopment,
    coverImageUrl: project.coverImageUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    demoStatus: project.demoStatus ?? "online",
    demoStatusMessageZh: project.demoStatusMessageZh ?? "",
    demoStatusMessageEn: project.demoStatusMessageEn ?? "",
    githubUrl: project.githubUrl ?? "",
    videoUrl: project.videoUrl ?? "",
    techStack: (project.techStack ?? []).join(", "),
    tags: tagNames.join(", "),
    imagesText: images.map((i) => (i.altText ? `${i.url} | ${i.altText}` : i.url)).join("\n"),
    seoTitle: project.seoTitle ?? "",
    seoDescription: project.seoDescription ?? "",
    titleZh: pick(zh, "title"), subtitleZh: pick(zh, "subtitle"), summaryZh: pick(zh, "summary"),
    titleEn: pick(en, "title"), subtitleEn: pick(en, "subtitle"), summaryEn: pick(en, "summary"),
    backgroundZh: pick(zh, "background"), problemZh: pick(zh, "problem"), purposeZh: pick(zh, "purpose"),
    featuresZh: pick(zh, "features"), myRoleZh: pick(zh, "myRole"), processZh: pick(zh, "process"), outcomeZh: pick(zh, "outcome"),
    backgroundEn: pick(en, "background"), problemEn: pick(en, "problem"), purposeEn: pick(en, "purpose"),
    featuresEn: pick(en, "features"), myRoleEn: pick(en, "myRole"), processEn: pick(en, "process"), outcomeEn: pick(en, "outcome"),
  };
  // Resolve the project's category slug for the select.
  try {
    if (project.categoryId) {
      const [cat] = await getDb().select({ slug: projectCategories.slug }).from(projectCategories).where(eq(projectCategories.id, project.categoryId)).limit(1);
      initial.categorySlug = cat?.slug ?? "";
    }
  } catch { /* keep "" */ }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("editProject.title")}</h1>
      <p className="mt-1 text-sm text-muted">{zh?.title ?? project.slug} <span className="text-muted">· {project.slug} · {project.status}</span></p>
      <div className="mt-6"><ProjectEditForm initial={initial} categories={categories} locale={locale} /></div>
    </div>
  );
}
