"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ADMIN_LOCALE_COOKIE, adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";
export default function AdminLoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [locale, setLocale] = useState<Locale>("zh-TW");
  const router = useRouter();
  useEffect(() => {
    const match = new RegExp(`(?:^|;\\s*)${ADMIN_LOCALE_COOKIE}=([^;]+)`).exec(document.cookie);
    if (match?.[1] === "en") setLocale("en");
  }, []);
  const t = (key: string) => adminT(locale, key);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json", "x-admin-locale": locale }, body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? t("login.failed")); setBusy(false); return; }
    router.push("/admin"); router.refresh();
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4">
      <h1 className="text-2xl font-bold">WEIYUEN<span className="text-accent">.DEV</span> Admin</h1>
      <p className="mt-1 text-sm text-muted">{t("login.onlyAdmin")}</p>
      <form onSubmit={onSubmit} className="card mt-6 space-y-4">
        <label className="block text-sm font-medium">Email<input name="email" type="email" required className="mt-1" /></label>
        <label className="block text-sm font-medium">{t("login.password")}<input name="password" type="password" required minLength={8} className="mt-1" /></label>
        {error && <p className="text-sm text-[#C2410C]" role="alert">{error}</p>}
        <button className="btn-primary w-full justify-center" disabled={busy}>{busy ? t("login.busy") : t("login.submit")}</button>
      </form>
      <p className="mt-4 text-xs leading-relaxed text-muted">{t("login.setup")}</p>
    </div>
  );
}
