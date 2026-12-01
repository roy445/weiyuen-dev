import Link from "next/link";
import { getDb } from "@/lib/db";
import { projects, projectTranslations } from "@/lib/db/schema";
import { eq, desc, isNull } from "drizzle-orm";
import ProjectCreateForm from "@/components/admin/ProjectCreateForm";
import { DeleteButton } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminProjects() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let rows: { id: string; slug: string; status: string; featured: boolean; title: string | null; demoStatus: string }[] = [];
  try {
    const db = getDb();
    rows = (await db.select({ id: projects.id, slug: projects.slug, status: projects.status, featured: projects.featured, demoStatus: projects.demoStatus, title: projectTranslations.title }).from(projects).leftJoin(projectTranslations, eq(projectTranslations.projectId, projects.id)).where(isNull(projects.deletedAt)).orderBy(desc(projects.createdAt))).map((r) => ({ ...r, title: r.title ?? r.slug }));
  } catch { /* empty */ }
  const demoLabel: Record<string, string> = { online: t("common.demo.online"), cooling: t("common.demo.cooling"), waking: t("common.demo.waking"), offline: t("common.demo.offline") };
  const statusLabel: Record<string, string> = { draft: t("common.status.draft"), published: t("common.status.published"), in_development: t("common.status.inDevelopment"), paused: t("common.status.paused"), archived: t("common.status.archived") };
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.projects")}</h1>
      <p className="mt-1 text-sm text-muted">{t("projects.note")}</p>
      <div className="mt-6"><ProjectCreateForm locale={locale} /></div>
      <div className="card mt-6">
        {rows.length === 0 ? <p className="text-sm text-muted">{t("projects.empty")}</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm"><thead><tr className="text-left text-muted"><th className="py-2">{t("projects.title")}</th><th>{t("projects.slug")}</th><th>{t("projects.status")}</th><th>{t("projects.linkStatus")}</th><th>{t("projects.featured")}</th><th>{t("projects.actions")}</th></tr></thead>
          <tbody>{rows.map((r) => (<tr key={r.id} className="border-t border-line"><td className="py-2 font-medium">{r.title}</td><td>{r.slug}</td><td>{statusLabel[r.status] ?? r.status}</td><td>{demoLabel[r.demoStatus] ?? r.demoStatus}</td><td>{r.featured ? "★" : ""}</td><td className="flex gap-3 py-2"><Link href={`/admin/projects/${r.id}/edit`} className="text-accent underline">{t("projects.edit")}</Link><Link href={`/zh-TW/projects/${r.slug}`} target="_blank" className="text-accent underline">{t("projects.preview")}</Link><DeleteButton url={`/api/admin/projects?id=${r.id}`} label={t("common.delete")} locale={locale} /></td></tr>))}</tbody></table></div>
        )}
      </div>
    </div>
  );
}
