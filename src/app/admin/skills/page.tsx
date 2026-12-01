import { getDb } from "@/lib/db";
import { skills } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { SimpleCreateForm, DeleteButton } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminSkills() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let rows: typeof skills.$inferSelect[] = [];
  try { rows = await getDb().select().from(skills).orderBy(desc(skills.createdAt)); } catch { /* empty */ }
  const levelLabel: Record<string, string> = { using: t("level.using"), learning: t("level.learning"), used_in_project: t("level.used_in_project"), planned: t("level.planned") };
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.skills")}</h1>
      <p className="mt-1 text-sm text-muted">{t("skills.note")}</p>
      <div className="mt-6"><SimpleCreateForm endpoint="/api/admin/skills" buttonLabel={t("skills.add")} locale={locale} fields={[
        { name: "name", label: t("skills.name") },
        { name: "nameEn", label: t("skills.nameEn") },
        { name: "categorySlug", label: t("skills.categorySlug") },
        { name: "level", label: t("skills.level"), options: ["using", "learning", "used_in_project", "planned"] },
        { name: "descriptionZh", label: t("skills.descriptionZh"), type: "textarea" },
        { name: "descriptionEn", label: t("skills.descriptionEn"), type: "textarea" },
      ]} /></div>
      <div className="card mt-6">{rows.length === 0 ? <p className="text-sm text-muted">{t("skills.empty")}</p> : <ul className="space-y-2 text-sm">{rows.map((s) => (<li key={s.id} className="flex justify-between border-b border-line pb-2 last:border-0"><span><strong>{s.name}</strong> · {levelLabel[s.level] ?? s.level} · {s.isPublic ? t("common.public") : t("common.hidden")}</span><DeleteButton url={`/api/admin/skills?id=${s.id}`} label={t("common.delete")} locale={locale} /></li>))}</ul>}</div>
    </div>
  );
}
