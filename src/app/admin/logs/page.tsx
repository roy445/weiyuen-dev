import ErrorLogViewer from "@/components/admin/ErrorLogs";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
export const dynamic = "force-dynamic";
export default function AdminErrorLogs() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("nav.logs")}</h1>
      <p className="mt-1 text-sm text-muted">{t("logs.note")}</p>
      <div className="mt-6"><ErrorLogViewer locale={locale} /></div>
    </div>
  );
}
