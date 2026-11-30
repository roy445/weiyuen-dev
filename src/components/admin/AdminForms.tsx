"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";

// All form components accept an optional `locale` prop (default "zh-TW").
// Server admin pages pass the locale from getAdminLocale().
type WithLocale = { locale?: Locale };
const tt = (locale: Locale | undefined, key: string) => adminT(locale ?? "zh-TW", key);

function statusOptions(locale: Locale | undefined) {
  return [
    { value: "online", label: tt(locale, "siteStatus.online"), desc: tt(locale, "siteStatus.onlineDesc") },
    { value: "warming", label: tt(locale, "siteStatus.warming"), desc: tt(locale, "siteStatus.warmingDesc") },
    { value: "maintenance", label: tt(locale, "siteStatus.maintenance"), desc: tt(locale, "siteStatus.maintenanceDesc") },
    { value: "offline", label: tt(locale, "siteStatus.offline"), desc: tt(locale, "siteStatus.offlineDesc") },
  ] as const;
}

// Manual site-status switch (Admin → Settings). Saves via the existing
// /api/admin/settings endpoint (server-side admin guard + activity log).
// Changing the status never locks the admin out: /admin and /api/auth are
// not covered by the public status gate.
export function SiteStatusControl({ locale }: WithLocale) {
  const [status, setStatus] = useState("online");
  const [msgZh, setMsgZh] = useState("");
  const [msgEn, setMsgEn] = useState("");
  const [saved, setSaved] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => {
      const rows: { key: string; value: string | null }[] = d.settings ?? [];
      const get = (k: string) => rows.find((x) => x.key === k)?.value ?? "";
      if (get("site_status")) setStatus(get("site_status"));
      setMsgZh(get("status_message_zh"));
      setMsgEn(get("status_message_en"));
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);
  const save = async () => {
    setSaved("");
    const posts = [
      { key: "site_status", value: status },
      { key: "status_message_zh", value: msgZh || null },
      { key: "status_message_en", value: msgEn || null },
    ];
    for (const b of posts) {
      const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
      if (!res.ok) { setSaved(tt(locale, "common.saveFailed")); return; }
    }
    setSaved(tt(locale, "siteStatus.saved"));
  };
  const options = statusOptions(locale);
  const current = options.find((o) => o.value === status);
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{tt(locale, "siteStatus.title")}</h2>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "siteStatus.intro")}</p>
      <label className="block text-sm font-medium">{tt(locale, "siteStatus.current")}
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1" disabled={!loaded}>
          {options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      </label>
      {current ? <p className="text-xs text-muted">{current.desc}</p> : null}
      <label className="block text-sm font-medium">{tt(locale, "siteStatus.msgZh")}
        <textarea value={msgZh} onChange={(e) => setMsgZh(e.target.value)} rows={2} maxLength={500} className="mt-1" placeholder={tt(locale, "siteStatus.msgZhPlaceholder")} />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "siteStatus.msgEn")}
        <textarea value={msgEn} onChange={(e) => setMsgEn(e.target.value)} rows={2} maxLength={500} className="mt-1" placeholder="e.g. The database is waking up — back in about 30 seconds." />
      </label>
      <div>
        <button className="btn-primary" onClick={save} disabled={!loaded}>{tt(locale, "siteStatus.save")}</button>
        {saved && <span className="ml-2 text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}

export function DeleteButton({ url, label, locale }: { url: string; label: string } & WithLocale) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  return confirming ? (
    <span className="inline-flex gap-2">
      <button className="text-xs font-medium text-[#C2410C] underline" onClick={async () => { await fetch(url, { method: "DELETE" }); router.refresh(); }}>{tt(locale, "common.confirmDelete")}</button>
      <button className="text-xs text-muted underline" onClick={() => setConfirming(false)}>{tt(locale, "common.cancel")}</button>
    </span>
  ) : (<button className="text-xs text-[#C2410C] underline" onClick={() => setConfirming(true)}>{label}</button>);
}

export function MessageStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  return (
    <select value={status} onChange={async (e) => { await fetch("/api/admin/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: e.target.value }) }); router.refresh(); }} className="!w-auto !py-1 text-xs">
      {["unread", "read", "in_progress", "done", "archived", "spam"].map((s) => (<option key={s} value={s}>{s}</option>))}
    </select>
  );
}

export function MediaUpload({ locale }: WithLocale) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const fd = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(data.error ?? tt(locale, "media.uploadFailed")); return; }
      setMsg(tt(locale, "media.uploadSuccess") + (data.asset?.url ?? "")); router.refresh();
    }}>
      <h2 className="font-semibold">{tt(locale, "media.uploadTitle")}</h2>
      <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" required className="border-0 p-0" />
      <p className="text-xs text-muted">{tt(locale, "media.uploadNote")}</p>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <button className="btn-primary">{tt(locale, "media.upload")}</button>
    </form>
  );
}

export function SettingsField({ settingKey, label, initial, multiline, locale }: { settingKey: string; label: string; initial: string; multiline?: boolean } & WithLocale) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState("");
  return (
    <div className="card">
      <label className="block text-sm font-medium">{label}
        {multiline ? <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={4} className="mt-1" /> : <input value={value} onChange={(e) => setValue(e.target.value)} className="mt-1" />}
      </label>
      <button className="btn-secondary mt-3" onClick={async () => {
        const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: settingKey, value }) });
        setSaved(res.ok ? tt(locale, "common.saved") : tt(locale, "common.saveFailed"));
      }}>{tt(locale, "common.save")}</button>
      {saved && <span className="ml-2 text-xs text-muted">{saved}</span>}
    </div>
  );
}

// Bilingual settings field: two inputs (Chinese + English) for one
// site_settings key. Saves { key, value: zh, valueZh: zh, valueEn: en } —
// the API nulls valueZh/valueEn when they are omitted, so a single-language
// save would silently wipe the other language. Sending both every time
// keeps the two languages independent.
export function BilingualSettingsField({ settingKey, zhLabel, enLabel, initialZh, initialEn, multiline, locale }: { settingKey: string; zhLabel: string; enLabel: string; initialZh: string; initialEn: string; multiline?: boolean } & WithLocale) {
  const [zh, setZh] = useState(initialZh);
  const [en, setEn] = useState(initialEn);
  const [saved, setSaved] = useState("");
  return (
    <div className="card space-y-3">
      <label className="block text-sm font-medium">{zhLabel}
        {multiline ? <textarea value={zh} onChange={(e) => setZh(e.target.value)} rows={4} className="mt-1" /> : <input value={zh} onChange={(e) => setZh(e.target.value)} className="mt-1" />}
      </label>
      <label className="block text-sm font-medium">{enLabel}
        {multiline ? <textarea value={en} onChange={(e) => setEn(e.target.value)} rows={4} className="mt-1" /> : <input value={en} onChange={(e) => setEn(e.target.value)} className="mt-1" />}
      </label>
      <div>
        <button className="btn-secondary" onClick={async () => {
          const res = await fetch("/api/admin/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: settingKey, value: zh, valueZh: zh, valueEn: en }) });
          setSaved(res.ok ? tt(locale, "common.saved") : tt(locale, "common.saveFailed"));
        }}>{tt(locale, "common.save")}</button>
        {saved && <span className="ml-2 text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}

export function ChangePasswordForm({ locale }: WithLocale) {
  const [msg, setMsg] = useState("");
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const fd = new FormData(e.currentTarget);
      const res = await fetch("/api/admin/change-password", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-locale": locale ?? "zh-TW" }, body: JSON.stringify({ currentPassword: fd.get("currentPassword"), newPassword: fd.get("newPassword") }) });
      const data = await res.json().catch(() => ({}));
      setMsg(res.ok ? tt(locale, "security.passwordUpdated") : (data.error ?? tt(locale, "security.updateFailed")));
      if (res.ok) (e.target as HTMLFormElement).reset();
    }}>
      <h2 className="font-semibold">{tt(locale, "security.changePassword")}</h2>
      <label className="block text-sm">{tt(locale, "security.currentPassword")}<input name="currentPassword" type="password" required className="mt-1" /></label>
      <label className="block text-sm">{tt(locale, "security.newPassword")}<input name="newPassword" type="password" required minLength={12} className="mt-1" /></label>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <button className="btn-primary">{tt(locale, "security.updatePassword")}</button>
    </form>
  );
}

export function SimpleCreateForm({ endpoint, fields, buttonLabel, locale }: { endpoint: string; fields: { name: string; label: string; type?: string; options?: string[] }[]; buttonLabel: string } & WithLocale) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <form className="card space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setMsg("");
      const fd = new FormData(e.currentTarget);
      const body: Record<string, unknown> = {};
      for (const f of fields) body[f.name] = fd.get(f.name);
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg(data.error ?? tt(locale, "common.createFailed")); return; }
      (e.target as HTMLFormElement).reset(); router.refresh();
    }}>
      <h2 className="font-semibold">{buttonLabel}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.name} className="text-sm">{f.label}
            {f.options ? <select name={f.name} className="mt-1">{f.options.map((o) => (<option key={o} value={o}>{o}</option>))}</select>
              : f.type === "textarea" ? <textarea name={f.name} rows={2} className="mt-1" /> : <input name={f.name} required={f.name === "name" || f.name === "titleZh" || f.name === "slug"} className="mt-1" />}
          </label>
        ))}
      </div>
      {msg && <p className="text-sm text-[#C2410C]" role="alert">{msg}</p>}
      <button className="btn-primary">{buttonLabel}</button>
    </form>
  );
}
