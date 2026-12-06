"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";

// TOTP enrolment / management form (redesign v7, admin-only wording).
// Phases: "setup" (QR + manual key, then a 6-digit code) → "backup"
// (the 10 backup codes, shown ONCE) → "manage" (TOTP on: regenerate
// backup codes, or disable with the password). When TOTP is already
// enabled the form opens in "manage".
export default function TotpSetupForm({ locale, enabled: initiallyEnabled }: { locale: Locale; enabled: boolean }) {
  const t = (key: string) => adminT(locale, key);
  const router = useRouter();
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const [phase, setPhase] = useState<"setup" | "backup" | "manage">(initiallyEnabled ? "manage" : "setup");
  const [qr, setQr] = useState("");
  const [manualKey, setManualKey] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(initiallyEnabled);

  async function loadSetup() {
    setLoaded(false); setError("");
    try {
      const res = await fetch("/api/admin/totp/setup");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("totp.loadFailed")); setLoaded(true); return; }
      setQr(data.qrDataUrl ?? ""); setManualKey(data.manualKey ?? "");
    } catch { setError(t("totp.loadFailed")); }
    setLoaded(true);
  }
  useEffect(() => { if (!initiallyEnabled) void loadSetup(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function verify(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNote("");
    try {
      const res = await fetch("/api/admin/totp/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("totp.failed")); setBusy(false); return; }
      setBackupCodes(data.backupCodes ?? []); setEnabled(true); setPhase("backup"); setNote(t("totp.enabled"));
    } catch { setError(t("totp.failed")); }
    setBusy(false);
  }

  async function regenerate() {
    setBusy(true); setError(""); setNote("");
    try {
      const res = await fetch("/api/admin/totp/backup-codes", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("totp.regenerateFailed")); setBusy(false); return; }
      setBackupCodes(data.backupCodes ?? []); setPhase("backup"); setNote(t("totp.regenerated"));
    } catch { setError(t("totp.regenerateFailed")); }
    setBusy(false);
  }

  async function disable(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNote("");
    try {
      const res = await fetch("/api/admin/totp/disable", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("totp.disableFailed")); setBusy(false); return; }
      setPassword(""); setEnabled(false); setPhase("setup"); setNote(t("totp.disabled"));
      await loadSetup();
    } catch { setError(t("totp.disableFailed")); }
    setBusy(false);
  }

  if (phase === "backup") {
    return (
      <div className="card">
        <h2 className="font-semibold">{t("totp.backupTitle")}</h2>
        {note && <p className="mt-2 text-sm text-muted">{note}</p>}
        <p className="mt-2 text-sm font-semibold text-danger">{t("totp.backupNote")}</p>
        <ul className="mt-4 space-y-1 font-mono text-sm">
          {backupCodes.map((c) => (<li key={c} className="rounded bg-paper px-3 py-1">{c}</li>))}
        </ul>
        <Link href="/admin" className="btn-primary mt-6 inline-flex" onClick={() => router.refresh()}>{t("totp.backupDone")}</Link>
      </div>
    );
  }

  if (phase === "manage") {
    return (
      <div className="space-y-6">
        <div className="card">
          <p className="text-sm">{t("totp.status")}：<strong>{t("totp.statusOn")}</strong></p>
          <p className="mt-2 text-sm text-muted">{t("totp.regenerateNote")}</p>
          <button className="btn-primary mt-4" onClick={() => void regenerate()} disabled={busy}>{t("totp.regenerate")}</button>
          {error && <p className="mt-2 text-sm text-danger" role="alert">{error}</p>}
        </div>
        <form className="card" onSubmit={disable}>
          <h2 className="font-semibold">{t("totp.disableTitle")}</h2>
          <p className="mt-1 text-sm text-muted">{t("totp.disableNote")}</p>
          <label className="mt-4 block text-sm font-medium">{t("totp.password")}<input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" /></label>
          <button className="btn-primary mt-4" disabled={busy}>{t("totp.disable")}</button>
        </form>
      </div>
    );
  }

  return (
    <div className="card">
      <p className="text-sm text-muted">{t("totp.required")}</p>
      {!loaded && <p className="mt-4 text-sm text-muted">{t("logs.loading")}</p>}
      {loaded && !qr && <p className="mt-4 text-sm text-danger" role="alert">{error || t("totp.loadFailed")}</p>}
      {loaded && qr && (
        <>
          <p className="mt-4 text-sm font-medium">{t("totp.step1")}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={t("totp.qrAlt")} width={200} height={200} className="mt-2 rounded bg-white p-2" />
          <p className="mt-2 text-sm">{t("totp.manualKey")}：<code className="break-all font-mono text-xs">{manualKey}</code></p>
          <form onSubmit={verify} className="mt-4 space-y-4">
            <label className="block text-sm font-medium">{t("totp.step2")}<input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={6} placeholder="123456" className="mt-1 font-mono tracking-widest" /></label>
            {error && <p className="text-sm text-danger" role="alert">{error}</p>}
            {note && <p className="text-sm text-muted">{note}</p>}
            <button className="btn-primary" disabled={busy || code.length !== 6}>{busy ? t("totp.verifying") : t("totp.verify")}</button>
          </form>
        </>
      )}
    </div>
  );
}
