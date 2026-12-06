import { getCurrentAdmin } from "@/lib/auth";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
import TotpSetupForm from "@/components/admin/TotpSetupForm";
export const dynamic = "force-dynamic";

// TOTP enrolment page (redesign v7, admin-only). The admin layout
// forces every admin without TOTP here until enrolment completes, so
// this page is the only admin page reachable with TOTP off. After the
// first code verifies, the 10 backup codes are shown ONCE on this page.
export default async function TotpSetupPage() {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const admin = await getCurrentAdmin();
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("totp.title")}</h1>
      <div className="mt-6"><TotpSetupForm locale={locale} enabled={admin?.totpEnabled ?? false} /></div>
    </div>
  );
}
