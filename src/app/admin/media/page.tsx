import Image from "next/image";
import { getDb } from "@/lib/db";
import { mediaAssets } from "@/lib/db/schema";
import { desc } from "drizzle-orm";
import { MediaUpload, DeleteButton } from "@/components/admin/AdminForms";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default async function AdminMedia() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  let rows: typeof mediaAssets.$inferSelect[] = [];
  try { rows = await getDb().select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt)).limit(100); } catch { /* empty */ }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.media")}</h1>
      <p className="mt-1 text-sm text-muted">{t("media.driver").replace("{DRIVER}", process.env.STORAGE_DRIVER ?? "local")}</p>
      <div className="mt-6"><MediaUpload locale={locale} /></div>
      {rows.length === 0 ? <div className="card mt-6 text-center text-sm text-muted">{t("media.empty")}</div> : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map((a) => (
          <div key={a.id} className="card p-3">
            <div className="relative aspect-video overflow-hidden rounded bg-[#FFF1D6]"><Image src={a.url} alt={a.originalName ?? a.filename} fill className="object-cover" sizes="33vw" /></div>
            <p className="mt-2 truncate text-xs font-medium">{a.originalName ?? a.filename}</p>
            <p className="text-xs text-muted">{a.mimeType} · {(a.sizeBytes / 1024).toFixed(1)} KB · {a.createdAt ? new Date(a.createdAt).toLocaleDateString(locale) : ""}</p>
            <p className="mt-1 break-all text-xs text-accent">{a.url}</p>
            <div className="mt-2"><DeleteButton url={`/api/admin/media?id=${a.id}`} label={t("common.delete")} locale={locale} /></div>
          </div>
        ))}</div>
      )}
    </div>
  );
}
