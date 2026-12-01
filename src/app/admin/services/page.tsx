import { getDb } from "@/lib/db";
import { services } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { SimpleCreateForm, DeleteButton } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminServices() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let rows: typeof services.$inferSelect[] = [];
  try { rows = await getDb().select().from(services).orderBy(desc(services.createdAt)); } catch { /* empty */ }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.services")}</h1>
      <div className="mt-6"><SimpleCreateForm endpoint="/api/admin/services" buttonLabel={t("services.add")} locale={locale} fields={[
        { name: "slug", label: t("services.slug") }, { name: "titleZh", label: t("services.titleZh") }, { name: "titleEn", label: t("services.titleEn") },
        { name: "descriptionZh", label: t("services.descriptionZh"), type: "textarea" }, { name: "descriptionEn", label: t("services.descriptionEn"), type: "textarea" },
      ]} /></div>
      <div className="card mt-6">{rows.length === 0 ? <p className="text-sm text-muted">{t("services.empty")}</p> : <ul className="space-y-2 text-sm">{rows.map((s) => (<li key={s.id} className="flex justify-between border-b border-line pb-2 last:border-0"><span><strong>{s.titleZh}</strong> · {s.titleEn} · {s.isPublic ? t("common.public") : t("common.unlisted")}</span><DeleteButton url={`/api/admin/services?id=${s.id}`} label={t("common.delete")} locale={locale} /></li>))}</ul>}</div>
    </div>
  );
}
