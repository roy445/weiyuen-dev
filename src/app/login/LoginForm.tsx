"use client";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// Neutral wording only: heading is 登入, plain form, no backend-related
// wording anywhere on this page.
//
// Two steps (redesign v7): password first; when the server answers
// { totpRequired: true } (TOTP enabled for this account), the form swaps
// to a 6-digit code field — or a backup code, via the toggle — that POSTs
// to /api/<segment>/totp. Only { ok: true } from the second step enters.
export default function LoginForm({ loginPath }: { loginPath: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"password" | "totp">("password");
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const router = useRouter();
  const goAdmin = () => { router.push("/admin"); router.refresh(); };
  // The API path segment comes from the URL the user is on, never
  // hardcoded. Under the middleware rewrite usePathname() may report the
  // rewritten internal path ("/login") instead of the secret URL, so
  // prefer the URL segment and fall back to the server-passed segment —
  // which the middleware derived from the same request URL — when the
  // reported segment is the internal path (or empty).
  const pathname = usePathname();
  const fromUrl = pathname.split("/").filter(Boolean)[0] ?? "";
  const segment = fromUrl && fromUrl !== "login" ? fromUrl : loginPath;
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch(`/api/${segment}/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "登入失敗，請稍後再試。"); setBusy(false); return; }
    if (data.totpRequired) { setStep("totp"); setBusy(false); return; }
    goAdmin();
  }
  async function onTotpSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const body = useBackup ? { backupCode } : { code };
    const res = await fetch(`/api/${segment}/totp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "登入失敗，請稍後再試。"); setBusy(false); return; }
    goAdmin();
  }
  if (step === "totp") {
    return (
      <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
        <h1 className="text-2xl font-bold">登入</h1>
        <form onSubmit={onTotpSubmit} className="card mt-6 space-y-4">
          {useBackup ? (
            <label className="block text-sm font-medium">備用碼<input value={backupCode} onChange={(e) => setBackupCode(e.target.value.toUpperCase())} required className="mt-1 tracking-widest" placeholder="XXXX-XXXX" autoComplete="one-time-code" /></label>
          ) : (
            <label className="block text-sm font-medium">驗證碼<input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" required minLength={6} maxLength={6} className="mt-1 tracking-widest" placeholder="123456" autoComplete="one-time-code" /></label>
          )}
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <button className="btn-primary w-full justify-center" disabled={busy}>{busy ? "登入中…" : "登入"}</button>
          <button type="button" className="w-full text-center text-sm text-muted underline" onClick={() => { setUseBackup(!useBackup); setError(""); }}>
            {useBackup ? "改用驗證碼" : "改用備用碼"}
          </button>
        </form>
      </div>
    );
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-bold">登入</h1>
      <form onSubmit={onSubmit} className="card mt-6 space-y-4">
        <label className="block text-sm font-medium">信箱<input name="email" type="email" required className="mt-1" /></label>
        <label className="block text-sm font-medium">密碼<input name="password" type="password" required minLength={8} className="mt-1" /></label>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <button className="btn-primary w-full justify-center" disabled={busy}>{busy ? "登入中…" : "登入"}</button>
      </form>
    </div>
  );
}
