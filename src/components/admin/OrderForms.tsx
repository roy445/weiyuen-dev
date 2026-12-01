"use client";
// Admin order forms — client components. They only ever call the admin
// order APIs (requireAdmin-guarded); the invite link is shown once after
// creation and is never stored in the browser beyond this page view.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";

type WithLocale = { locale: Locale };
const tt = (locale: Locale, key: string) => adminT(locale, key);

export type OrderRow = {
  id: string; clientName: string; clientEmail: string; locale: string;
  projectType: string; projectTitle: string | null; description: string | null;
  requirements: string | null; referenceLinks: string | null; desiredDate: string | null;
  status: string; startDate: string | null; estimatedDate: string | null;
  internalNotes: string | null; inviteEmailStatus: string | null;
  expiresAt: string; submittedAt: string | null; createdAt: string;
};

export function OrderCreateForm({ locale, prefillName, prefillEmail, contactMessageId }: WithLocale & {
  prefillName?: string; prefillEmail?: string; contactMessageId?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(prefillName ?? "");
  const [email, setEmail] = useState(prefillEmail ?? "");
  const [projectType, setProjectType] = useState("website");
  const [expiryDays, setExpiryDays] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [link, setLink] = useState("");
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(""); setLink("");
      const res = await fetch("/api/admin/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: name, clientEmail: email, projectType,
          expiryDays: expiryDays ? Number(expiryDays) : undefined,
          contactMessageId: contactMessageId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      if (!res.ok) { setMsg(data.error ?? tt(locale, "orders.createFailed")); return; }
      setLink(data.orderUrl ?? "");
      setMsg(data.emailSent ? tt(locale, "orders.emailSent") : tt(locale, "orders.emailNotSent"));
      router.refresh();
    }}>
      <h2 className="font-semibold">{tt(locale, "orders.createTitle")}</h2>
      <p className="text-xs text-muted">{tt(locale, "orders.createNote")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">{tt(locale, "orders.client")} — 姓名
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} className="mt-1" />
        </label>
        <label className="block text-sm font-medium">信箱
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} className="mt-1" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">{tt(locale, "orders.type")}
          <select value={projectType} onChange={(e) => setProjectType(e.target.value)} className="mt-1">
            <option value="website">{tt(locale, "orders.type.website")}</option>
            <option value="ai">{tt(locale, "orders.type.ai")}</option>
            <option value="other">{tt(locale, "orders.type.other")}</option>
          </select>
        </label>
        <label className="block text-sm font-medium">{tt(locale, "settings.orderExpiry")}
          <input type="number" min={1} max={30} value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} placeholder="7" className="mt-1" />
        </label>
      </div>
      <button className="btn-primary" disabled={busy}>{tt(locale, "orders.create")}</button>
      {link ? (
        <p className="break-all text-sm" role="status">
          {tt(locale, "orders.linkCreated")}{" "}
          <a href={link} target="_blank" rel="noreferrer" className="font-medium text-accent underline">{link}</a>
        </p>
      ) : null}
      {msg ? <p className="text-sm" role="status">{msg}</p> : null}
    </form>
  );
}

const NEXT_STATUS: Record<string, string[]> = {
  invited: ["invited"],
  submitted: ["submitted", "in_progress"],
  in_progress: ["in_progress", "delivered"],
  delivered: ["delivered", "completed"],
  completed: ["completed"],
};

export function OrderDatesForm({ locale, order }: WithLocale & { order: OrderRow }) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(order.startDate ?? "");
  const [estimatedDate, setEstimatedDate] = useState(order.estimatedDate ?? "");
  const [status, setStatus] = useState(order.status);
  const [notes, setNotes] = useState(order.internalNotes ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const locked = order.status !== "invited";
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg("");
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startDate: startDate || null, estimatedDate: estimatedDate || null, status, internalNotes: notes }),
      });
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      setMsg(res.ok ? tt(locale, "orders.saved") : (data.error ?? tt(locale, "orders.saveFailed")));
      if (res.ok) router.refresh();
    }}>
      <h2 className="font-semibold">{tt(locale, "orders.datesTitle")}</h2>
      {locked ? <p className="text-xs text-muted">{tt(locale, "orders.locked")}</p> : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium">{tt(locale, "orders.startDate")}
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1" />
        </label>
        <label className="block text-sm font-medium">{tt(locale, "orders.estimatedDate")}
          <input type="date" value={estimatedDate} onChange={(e) => setEstimatedDate(e.target.value)} className="mt-1" />
        </label>
        <label className="block text-sm font-medium">{tt(locale, "orders.status")}
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1">
            {(NEXT_STATUS[order.status] ?? [order.status]).map((s) => (<option key={s} value={s}>{tt(locale, `orders.status.${s}`)}</option>))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium">{tt(locale, "orders.notes")}
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={5000} className="mt-1" />
      </label>
      <button className="btn-primary" disabled={busy}>{tt(locale, "orders.save")}</button>
      {msg ? <span className="ml-2 text-xs text-muted" role="status">{msg}</span> : null}
    </form>
  );
}

export function OrderEmailForm({ locale, orderId }: WithLocale & { orderId: string }) {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [includeDates, setIncludeDates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg("");
      const res = await fetch(`/api/admin/orders/${orderId}/email`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message, includeDates }),
      });
      const data = await res.json().catch(() => ({}));
      setBusy(false);
      if (!res.ok) { setMsg(data.error ?? tt(locale, "orders.emailFailed")); return; }
      setMsg(data.emailSent ? tt(locale, "orders.emailSentOk") : tt(locale, "orders.emailNotSentNote"));
      if (data.emailSent) { setSubject(""); setMessage(""); }
      router.refresh();
    }}>
      <h2 className="font-semibold">{tt(locale, "orders.emailTitle")}</h2>
      <label className="block text-sm font-medium">{tt(locale, "orders.emailSubject")}
        <input value={subject} onChange={(e) => setSubject(e.target.value)} required maxLength={200} className="mt-1" />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "orders.emailMessage")}
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={5000} rows={5} className="mt-1" />
      </label>
      <label className="flex items-start gap-2 py-1 text-sm text-muted">
        <input type="checkbox" checked={includeDates} onChange={(e) => setIncludeDates(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{tt(locale, "orders.emailIncludeDates")}</span>
      </label>
      <button className="btn-primary" disabled={busy}>{tt(locale, "orders.emailSend")}</button>
      {msg ? <span className="ml-2 text-xs text-muted" role="status">{msg}</span> : null}
    </form>
  );
}

export function OrderRegenerateButton({ locale, orderId }: WithLocale & { orderId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [link, setLink] = useState("");
  return (
    <div className="card">
      <button className="btn-secondary" disabled={busy} onClick={async () => {
        if (!window.confirm(tt(locale, "orders.regenerateConfirm"))) return;
        setBusy(true); setMsg(""); setLink("");
        const res = await fetch(`/api/admin/orders/${orderId}/regenerate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sendInvite: true }) });
        const data = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) { setMsg(data.error ?? tt(locale, "orders.regenerateFailed")); return; }
        setLink(data.orderUrl ?? "");
        setMsg(data.emailSent ? tt(locale, "orders.emailSent") : tt(locale, "orders.emailNotSent"));
        router.refresh();
      }}>{tt(locale, "orders.regenerate")}</button>
      {link ? (
        <p className="mt-3 break-all text-sm" role="status">
          {tt(locale, "orders.newLink")}{" "}
          <a href={link} target="_blank" rel="noreferrer" className="font-medium text-accent underline">{link}</a>
        </p>
      ) : null}
      {msg ? <p className="mt-2 text-sm" role="status">{msg}</p> : null}
    </div>
  );
}
