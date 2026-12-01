import Link from "next/link";
import { getDb } from "@/lib/db";
import { orders, contactMessages } from "@/lib/db/schema";
import { desc, eq } from "drizzle-orm";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
import { OrderCreateForm } from "@/components/admin/OrderForms";

export const dynamic = "force-dynamic";

export default async function AdminOrders({ searchParams }: { searchParams: { from?: string } }) {
  const locale = getAdminLocale();
  const t = (key: string) => adminT(locale, key);
  const statusLabel: Record<string, string> = {
    invited: t("orders.status.invited"), submitted: t("orders.status.submitted"),
    in_progress: t("orders.status.in_progress"), delivered: t("orders.status.delivered"),
    completed: t("orders.status.completed"),
  };
  const typeLabel: Record<string, string> = {
    website: t("orders.type.website"), ai: t("orders.type.ai"), other: t("orders.type.other"),
  };
  const emailStatusLabel: Record<string, string> = {
    sent: t("orders.emailStatus.sent"), not_sent: t("orders.emailStatus.notSent"),
    not_sent_provider_unset: t("orders.emailStatus.notSent"), failed: t("orders.emailStatus.failed"),
  };
  let rows: typeof orders.$inferSelect[] = [];
  try { rows = await getDb().select().from(orders).orderBy(desc(orders.createdAt)).limit(200); } catch { /* empty */ }
  // Prefill from a contact message (Admin → Messages → create invite).
  let prefill: { id: string; name: string; email: string } | null = null;
  if (searchParams.from) {
    try {
      const [m] = await getDb().select().from(contactMessages).where(eq(contactMessages.id, searchParams.from)).limit(1);
      if (m) prefill = { id: m.id, name: m.name, email: m.email };
    } catch { /* ignore */ }
  }
  return (
    <div>
      <h1 className="text-2xl font-bold">{t("orders.title")}</h1>
      <div className="mt-6 space-y-4">
        <OrderCreateForm
          locale={locale}
          prefillName={prefill?.name}
          prefillEmail={prefill?.email}
          contactMessageId={prefill?.id}
        />
        {rows.length === 0 ? (
          <div className="card text-center text-sm text-muted">{t("orders.empty")}</div>
        ) : (
          <div className="space-y-4">
            {rows.map((o) => (
              <article key={o.id} className="card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{o.clientName} <span className="font-normal text-muted">· {o.clientEmail}</span></p>
                  <span className="rounded-full bg-sunny-soft px-3 py-1 text-xs font-bold">{statusLabel[o.status] ?? o.status}</span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {t("orders.type")}: {typeLabel[o.projectType] ?? o.projectType} · {t("orders.expires")}: {o.expiresAt ? new Date(o.expiresAt).toLocaleDateString(locale) : "—"}
                  {o.submittedAt ? ` · ${t("orders.submitted")}: ${new Date(o.submittedAt).toLocaleString(locale)}` : ""}
                  {o.inviteEmailStatus ? ` · ${t("orders.emailStatusLabel")}：${emailStatusLabel[o.inviteEmailStatus] ?? o.inviteEmailStatus}` : ""}
                </p>
                {o.projectTitle ? <p className="mt-2 text-sm">{o.projectTitle}</p> : null}
                <div className="mt-3">
                  <Link href={`/admin/orders/${o.id}`} className="text-sm font-medium text-accent underline">{t("orders.view")}</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
