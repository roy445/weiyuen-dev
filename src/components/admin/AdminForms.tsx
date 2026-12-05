"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";
import { postAdminJson, reportClientError, type AdminPostResult } from "@/lib/client-error";

// All form components accept an optional `locale` prop (default "zh-TW").
// Server admin pages pass the locale from getAdminLocale().
type WithLocale = { locale?: Locale };
const tt = (locale: Locale | undefined, key: string) => adminT(locale ?? "zh-TW", key);

// Failure label for a save: generic text + the error code, so the admin
// can see WHY it failed (and find the row in Admin → 錯誤記錄）.
function saveFailedLabel(locale: Locale | undefined, r: AdminPostResult): string {
  const code = typeof r.data.code === "string" && r.data.code ? r.data.code : r.status === 0 ? "E_NETWORK" : "E_CLIENT_SAVE";
  return `${tt(locale, "common.saveFailed")}（${code}）`;
}

// Report a failure from a form that does its own fetch (FormData uploads,
// change-password, simple creates): map the server's code, or E_NETWORK
// when the request never reached the server.
async function reportFormFailure(status: number, data: Record<string, unknown>, route: string, key?: string): Promise<void> {
  const serverCode = typeof data.code === "string" ? data.code : "";
  const code = serverCode === "E_ORIGIN_403" ? "E_ORIGIN_403"
    : serverCode === "E_AUTH_401" ? "E_AUTH_401"
    : serverCode === "E_VALIDATION_400" ? "E_VALIDATION_400"
    : "E_CLIENT_SAVE";
  await reportClientError(code, { route, key, status, origin: "present" });
}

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
      const r = await postAdminJson("/api/admin/settings", b, { key: b.key });
      if (!r.ok) { setSaved(saveFailedLabel(locale, r)); return; }
    }
    setSaved(tt(locale, "siteStatus.saved"));
  };
  const options = statusOptions(locale);
  const current = options.find((o) => o.value === status);
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{tt(locale, "siteStatus.title")}</h2>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "settings.hint.siteStatus")}</p>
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
        <textarea value={msgEn} onChange={(e) => setMsgEn(e.target.value)} rows={2} maxLength={500} className="mt-1" placeholder={tt(locale, "siteStatus.msgEnPlaceholder")} />
      </label>
      <div>
        <button className="btn-primary" onClick={save} disabled={!loaded}>{tt(locale, "siteStatus.save")}</button>
        {saved && <span className="ml-2 text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}

function themeOptions(locale: Locale | undefined) {
  return [
    { value: "", label: tt(locale, "theme.auto"), desc: tt(locale, "theme.autoDesc") },
    { value: "cute", label: tt(locale, "theme.cute"), desc: tt(locale, "theme.cuteDesc") },
    { value: "christmas", label: tt(locale, "theme.christmas"), desc: tt(locale, "theme.christmasDesc") },
    { value: "halloween", label: tt(locale, "theme.halloween"), desc: tt(locale, "theme.halloweenDesc") },
    { value: "premium", label: tt(locale, "theme.premium"), desc: tt(locale, "theme.premiumDesc") },
    { value: "gold", label: tt(locale, "theme.gold"), desc: tt(locale, "theme.goldDesc") },
    { value: "red", label: tt(locale, "theme.red"), desc: tt(locale, "theme.redDesc") },
    { value: "green", label: tt(locale, "theme.green"), desc: tt(locale, "theme.greenDesc") },
  ] as const;
}

// Manual theme switcher (Admin → Settings → 網站主題）. "" = auto by schedule.
// A manual choice always wins over schedules and festive defaults on the
// public site. Changing the theme never locks the admin out: the admin UI
// is not covered by the public theme gate.
export function ThemeControl({ locale }: WithLocale) {
  const [theme, setTheme] = useState("");
  const [saved, setSaved] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => {
      const rows: { key: string; value: string | null }[] = d.settings ?? [];
      setTheme(rows.find((x) => x.key === "site_theme")?.value ?? "");
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);
  const options = themeOptions(locale);
  const current = options.find((o) => o.value === theme);
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{tt(locale, "theme.title")}</h2>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "settings.hint.theme")}</p>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "theme.intro")}</p>
      <label className="block text-sm font-medium">{tt(locale, "theme.current")}
        <select value={theme} onChange={(e) => setTheme(e.target.value)} className="mt-1" disabled={!loaded}>
          {options.map((o) => (<option key={o.value || "auto"} value={o.value}>{o.label}</option>))}
        </select>
      </label>
      {current ? <p className="text-xs text-muted">{current.desc}</p> : null}
      <div>
        <button className="btn-primary" onClick={async () => {
          setSaved("");
          const r = await postAdminJson("/api/admin/settings", { key: "site_theme", value: theme || null }, { key: "site_theme" });
          setSaved(r.ok ? tt(locale, "theme.saved") : saveFailedLabel(locale, r));
        }} disabled={!loaded}>{tt(locale, "theme.save")}</button>
        {saved && <span className="ml-2 text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}

type ScheduleRow = { theme: string; start: string; end: string; enabled: boolean };
const SCHEDULE_THEMES = ["cute", "christmas", "halloween", "premium"] as const;

// Auto theme scheduling (Admin → Settings → 主題自動排程）. Each row is a
// theme + start/end date (YYYY-MM-DD, type="date") + enabled flag, stored
// as JSON in `theme_schedules`. A manual theme choice always wins over
// these rows; with no rows (or no matching row) the built-in festive
// defaults apply (Halloween Oct 1–31, Christmas Dec 1–26, otherwise cute).
export function ThemeScheduleControl({ locale }: WithLocale) {
  const [rows, setRows] = useState<ScheduleRow[]>([]);
  const [saved, setSaved] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => {
      const raw: string = d.settings?.find((x: { key: string }) => x.key === "theme_schedules")?.value ?? "";
      let parsed: ScheduleRow[] = [];
      try {
        const arr: unknown = JSON.parse(raw || "[]");
        if (Array.isArray(arr)) parsed = arr.filter((x): x is ScheduleRow => !!x && typeof x === "object" && (SCHEDULE_THEMES as readonly string[]).includes((x as Record<string, unknown>).theme as string) && typeof (x as Record<string, unknown>).start === "string" && typeof (x as Record<string, unknown>).end === "string").map((x) => ({ theme: x.theme, start: x.start, end: x.end, enabled: x.enabled !== false }));
      } catch { parsed = []; }
      setRows(parsed);
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);
  const setRow = (i: number, patch: Partial<ScheduleRow>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{tt(locale, "themeSchedule.title")}</h2>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "settings.hint.themeSchedule")}</p>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "themeSchedule.intro")}</p>
      {loaded && rows.length === 0 ? <p className="text-xs text-muted">{tt(locale, "themeSchedule.empty")}</p> : null}
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 border-t border-dashed border-line pt-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
          <label className="block text-xs font-medium">{tt(locale, "themeSchedule.theme")}
            <select value={r.theme} onChange={(e) => setRow(i, { theme: e.target.value })} className="mt-1">
              {SCHEDULE_THEMES.map((v) => (<option key={v} value={v}>{tt(locale, `theme.${v}`)}</option>))}
            </select>
          </label>
          <label className="block text-xs font-medium">{tt(locale, "themeSchedule.start")}
            <input type="date" value={r.start} onChange={(e) => setRow(i, { start: e.target.value })} className="mt-1" />
          </label>
          <label className="block text-xs font-medium">{tt(locale, "themeSchedule.end")}
            <input type="date" value={r.end} onChange={(e) => setRow(i, { end: e.target.value })} className="mt-1" />
          </label>
          <span className="flex items-center gap-3">
            <label className="flex items-center gap-1 text-xs font-medium"><input type="checkbox" checked={r.enabled} onChange={(e) => setRow(i, { enabled: e.target.checked })} className="!w-auto" />{tt(locale, "themeSchedule.enabled")}</label>
            <button type="button" className="text-xs text-danger underline" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>{tt(locale, "themeSchedule.delete")}</button>
          </span>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-secondary" onClick={() => setRows((rs) => [...rs, { theme: "christmas", start: "", end: "", enabled: true }])} disabled={!loaded}>{tt(locale, "themeSchedule.add")}</button>
        <button className="btn-primary" onClick={async () => {
          setSaved("");
          // Both bounds are required: the server rejects empty start/end
          // (isValidSchedulesJson) and a row saved with empty dates used
          // to vanish silently on read (parseSchedules drops it).
          if (rows.some((r) => !r.start || !r.end)) { setSaved(tt(locale, "themeSchedule.datesRequired")); return; }
          const r = await postAdminJson("/api/admin/settings", { key: "theme_schedules", value: JSON.stringify(rows) }, { key: "theme_schedules" });
          setSaved(r.ok ? tt(locale, "themeSchedule.saved") : saveFailedLabel(locale, r));
        }} disabled={!loaded}>{tt(locale, "themeSchedule.save")}</button>
        {saved && <span className="text-xs text-muted">{saved}</span>}
      </div>
    </div>
  );
}

// Promo / announcement banner (Admin → Settings → 優惠公告）. Stores a
// bilingual message + discount label and an optional theme tie-in. There
// is deliberately NO price field: prices must never appear in a promo.
export function PromoControl({ locale }: WithLocale) {
  const [enabled, setEnabled] = useState(false);
  const [labelZh, setLabelZh] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [messageZh, setMessageZh] = useState("");
  const [messageEn, setMessageEn] = useState("");
  const [theme, setTheme] = useState("");
  const [saved, setSaved] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    fetch("/api/admin/settings").then((r) => r.json()).then((d) => {
      const rows: { key: string; value: string | null }[] = d.settings ?? [];
      const get = (k: string) => rows.find((x) => x.key === k)?.value ?? "";
      setEnabled(get("promo_enabled") === "1");
      setLabelZh(get("promo_label_zh"));
      setLabelEn(get("promo_label_en"));
      setMessageZh(get("promo_message_zh"));
      setMessageEn(get("promo_message_en"));
      setTheme(get("promo_theme"));
      setLoaded(true);
    }).catch(() => setLoaded(true));
  }, []);
  const save = async () => {
    setSaved("");
    const posts = [
      { key: "promo_enabled", value: enabled ? "1" : "0" },
      { key: "promo_label_zh", value: labelZh || null },
      { key: "promo_label_en", value: labelEn || null },
      { key: "promo_message_zh", value: messageZh || null },
      { key: "promo_message_en", value: messageEn || null },
      { key: "promo_theme", value: theme || null },
    ];
    for (const b of posts) {
      const r = await postAdminJson("/api/admin/settings", b, { key: b.key });
      if (!r.ok) { setSaved(saveFailedLabel(locale, r)); return; }
    }
    setSaved(tt(locale, "promo.saved"));
  };
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">{tt(locale, "promo.title")}</h2>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "settings.hint.promo")}</p>
      <p className="text-xs leading-relaxed text-muted">{tt(locale, "promo.intro")}</p>
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="!w-auto" disabled={!loaded} />
        {tt(locale, "promo.enabled")}
      </label>
      <label className="block text-sm font-medium">{tt(locale, "promo.labelZh")}
        <input value={labelZh} onChange={(e) => setLabelZh(e.target.value)} maxLength={300} className="mt-1" disabled={!loaded} />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "promo.labelEn")}
        <input value={labelEn} onChange={(e) => setLabelEn(e.target.value)} maxLength={300} className="mt-1" disabled={!loaded} />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "promo.messageZh")}
        <textarea value={messageZh} onChange={(e) => setMessageZh(e.target.value)} rows={2} maxLength={300} className="mt-1" placeholder={tt(locale, "promo.messageZhPlaceholder")} disabled={!loaded} />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "promo.messageEn")}
        <textarea value={messageEn} onChange={(e) => setMessageEn(e.target.value)} rows={2} maxLength={300} className="mt-1" placeholder={tt(locale, "promo.messageEnPlaceholder")} disabled={!loaded} />
      </label>
      <label className="block text-sm font-medium">{tt(locale, "promo.theme")}
        <select value={theme} onChange={(e) => setTheme(e.target.value)} className="mt-1" disabled={!loaded}>
          <option value="">{tt(locale, "promo.themeAll")}</option>
          {SCHEDULE_THEMES.map((v) => (<option key={v} value={v}>{tt(locale, `theme.${v}`)}</option>))}
        </select>
      </label>
      <div>
        <button className="btn-primary" onClick={save} disabled={!loaded}>{tt(locale, "promo.save")}</button>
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
      <button className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-danger underline" onClick={async () => { await fetch(url, { method: "DELETE" }); router.refresh(); }}>{tt(locale, "common.confirmDelete")}</button>
      <button className="inline-flex min-h-11 items-center px-2 text-xs text-muted underline" onClick={() => setConfirming(false)}>{tt(locale, "common.cancel")}</button>
    </span>
  ) : (<button className="inline-flex min-h-11 items-center px-2 text-xs text-danger underline" onClick={() => setConfirming(true)}>{label}</button>);
}

export function MessageStatus({ id, status, locale = "zh-TW" }: { id: string; status: string; locale?: Locale }) {
  const router = useRouter();
  const statusLabel: Record<string, string> = {
    unread: adminT(locale, "messages.status.unread"), read: adminT(locale, "messages.status.read"),
    in_progress: adminT(locale, "messages.status.in_progress"), done: adminT(locale, "messages.status.done"),
    archived: adminT(locale, "messages.status.archived"), spam: adminT(locale, "messages.status.spam"),
  };
  return (
    <select value={status} onChange={async (e) => { await fetch("/api/admin/messages", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: e.target.value }) }); router.refresh(); }} className="!w-auto !py-1 text-xs">
      {["unread", "read", "in_progress", "done", "archived", "spam"].map((s) => (<option key={s} value={s}>{statusLabel[s] ?? s}</option>))}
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
      let res: Response | null = null;
      try {
        res = await fetch("/api/admin/media", { method: "POST", body: fd });
      } catch {
        await reportClientError("E_NETWORK", { route: "/api/admin/media", origin: "present" });
        setMsg(tt(locale, "media.uploadFailed")); return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { await reportFormFailure(res.status, data, "/api/admin/media"); setMsg(data.error ?? tt(locale, "media.uploadFailed")); return; }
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

export function SettingsField({ settingKey, label, initial, multiline, hint, locale }: { settingKey: string; label: string; initial: string; multiline?: boolean; hint?: string } & WithLocale) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState("");
  return (
    <div className="card">
      <label className="block text-sm font-medium">{label}
        {multiline ? <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={4} className="mt-1" /> : <input value={value} onChange={(e) => setValue(e.target.value)} className="mt-1" />}
      </label>
      {hint ? <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p> : null}
      <button className="btn-secondary mt-3" onClick={async () => {
        const r = await postAdminJson("/api/admin/settings", { key: settingKey, value }, { key: settingKey });
        setSaved(r.ok ? tt(locale, "common.saved") : saveFailedLabel(locale, r));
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
          const r = await postAdminJson("/api/admin/settings", { key: settingKey, value: zh, valueZh: zh, valueEn: en }, { key: settingKey });
          setSaved(r.ok ? tt(locale, "common.saved") : saveFailedLabel(locale, r));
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
      let res: Response | null = null;
      try {
        res = await fetch("/api/admin/change-password", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-locale": locale ?? "zh-TW" }, body: JSON.stringify({ currentPassword: fd.get("currentPassword"), newPassword: fd.get("newPassword") }) });
      } catch {
        await reportClientError("E_NETWORK", { route: "/api/admin/change-password", origin: "present" });
        setMsg(tt(locale, "security.updateFailed")); return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) await reportFormFailure(res.status, data, "/api/admin/change-password");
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
      let res: Response | null = null;
      try {
        res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      } catch {
        await reportClientError("E_NETWORK", { route: endpoint, origin: "present" });
        setMsg(tt(locale, "common.createFailed")); return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { await reportFormFailure(res.status, data, endpoint); setMsg(data.error ?? tt(locale, "common.createFailed")); return; }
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
      {msg && <p className="text-sm text-danger" role="alert">{msg}</p>}
      <button className="btn-primary">{buttonLabel}</button>
    </form>
  );
}
