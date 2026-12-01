import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { orders, orderMessages } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { getAdminLocale, adminT } from "@/lib/admin-i18n";
import { isLocale, t as publicT, ORDER_TERM_KEYS, type Locale } from "@/lib/i18n";
import { OrderDatesForm, OrderEmailForm, OrderRegenerateButton, type OrderRow } from "@/components/admin/OrderForms";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetail({ params }: { params: { id: string } }) {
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
  const directionLabel: Record<string, string> = {
    system: t("orders.direction.system"), admin_to_client: t("orders.direction.adminToClient"),
    client_to_admin: t("orders.direction.clientToAdmin"),
  };
  const kindLabel: Record<string, string> = {
    invite: t("orders.kind.invite"), status: t("orders.kind.status"), question: t("orders.kind.question"),
  };
  let order: typeof orders.$inferSelect | null = null;
  let messages: typeof orderMessages.$inferSelect[] = [];
  try {
    const db = getDb();
    const [o] = await db.select().from(orders).where(eq(orders.id, params.id)).limit(1);
    order = o ?? null;
    if (order) messages = await db.select().from(orderMessages).where(eq(orderMessages.orderId, order.id)).orderBy(desc(orderMessages.createdAt)).limit(100);
  } catch { /* not found below */ }
  if (!order) notFound();

  // The terms that apply to this order are shown in the order's own
  // language — the language the client saw and agreed to.
  const orderLocale: Locale = isLocale(order.locale) ? (order.locale as Locale) : "zh-TW";

  // Serialize dates for the client components (plain strings, no Date objects).
  const row: OrderRow = {
    id: order.id, clientName: order.clientName, clientEmail: order.clientEmail,
    locale: order.locale, projectType: order.projectType, projectTitle: order.projectTitle,
    description: order.description, requirements: order.requirements,
    referenceLinks: order.referenceLinks, desiredDate: order.desiredDate,
    status: order.status, startDate: order.startDate, estimatedDate: order.estimatedDate,
    internalNotes: order.internalNotes, inviteEmailStatus: order.inviteEmailStatus,
    expiresAt: order.expiresAt.toISOString(), submittedAt: order.submittedAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
  };
  const fields: [string, string | null][] = [
    [t("orders.client"), `${order.clientName} · ${order.clientEmail}`],
    [t("orders.type"), typeLabel[order.projectType] ?? order.projectType],
    [t("orders.field.project"), order.projectTitle],
    [t("orders.field.description"), order.description],
    [t("orders.field.requirements"), order.requirements],
    [t("orders.field.referenceLinks"), order.referenceLinks],
    [t("orders.field.desiredDate"), order.desiredDate],
  ];
  return (
    <div>
      <p className="text-sm"><Link href="/admin/orders" className="text-accent underline">← {t("orders.title")}</Link></p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{order.clientName}</h1>
        <span className="rounded-full bg-sunny-soft px-3 py-1 text-xs font-bold">{statusLabel[order.status] ?? order.status}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {order.clientEmail} · {t("orders.expires")}: {new Date(order.expiresAt).toLocaleString(locale)}
        {order.submittedAt ? ` · ${t("orders.submitted")}: ${new Date(order.submittedAt).toLocaleString(locale)}` : ""}
        {order.inviteEmailStatus ? ` · ${t("orders.emailStatusLabel")}：${emailStatusLabel[order.inviteEmailStatus] ?? order.inviteEmailStatus}` : ""}
      </p>

      <div className="mt-6 space-y-4">
        <section className="card">
          <h2 className="font-semibold">客戶填寫的內容</h2>
          {order.status === "invited" ? (
            <p className="mt-1 text-sm text-muted">客戶尚未填寫。</p>
          ) : (
            <dl className="mt-3 space-y-3">
              {fields.map(([k, v]) => (
                <div key={k} className="border-b border-line pb-3 last:border-0 last:pb-0">
                  <dt className="text-xs font-semibold text-muted">{k}</dt>
                  <dd className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">{v || "—"}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <OrderDatesForm locale={locale} order={row} />
        {order.status === "invited" ? <OrderRegenerateButton locale={locale} orderId={order.id} /> : null}
        <OrderEmailForm locale={locale} orderId={order.id} />

        <section className="card">
          <h2 className="font-semibold">{t("orders.terms")}</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
            {ORDER_TERM_KEYS.map((k) => (
              <li key={k}>{publicT(orderLocale, k)}</li>
            ))}
          </ol>
        </section>

        <section className="card">
          <h2 className="font-semibold">{t("orders.activity")}</h2>
          {messages.length === 0 ? (
            <p className="mt-2 text-sm text-muted">{t("orders.noActivity")}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {messages.map((m) => (
                <li key={m.id} className="border-b border-line pb-3 text-sm last:border-0 last:pb-0">
                  <p className="text-xs text-muted">
                    {m.createdAt ? new Date(m.createdAt).toLocaleString(locale) : ""} · {directionLabel[m.direction] ?? m.direction} · {kindLabel[m.kind] ?? m.kind}
                    {m.emailSent ? ` · ${t("orders.emailStatus.sent")}` : m.direction === "admin_to_client" ? ` · ${t("orders.emailStatus.notSent")}` : ""}
                  </p>
                  {m.subject ? <p className="mt-1 font-medium">{m.subject}</p> : null}
                  {m.body ? <p className="mt-1 whitespace-pre-line break-words leading-relaxed">{m.body}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
