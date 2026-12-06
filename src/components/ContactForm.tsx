"use client";
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { startProgress, doneProgress } from "@/components/anim/nprogress/NProgressBar";
const TYPES = ["website", "ai", "uiux", "bugfix", "feature", "collaboration", "other"] as const;
const TYPE_LABEL: Record<string, { zh: string; en: string }> = {
  website: { zh: "Website Development", en: "Website Development" },
  ai: { zh: "AI Integration", en: "AI Integration" },
  uiux: { zh: "UI/UX Design", en: "UI/UX Design" },
  bugfix: { zh: "Bug Fixing", en: "Bug Fixing" },
  feature: { zh: "Feature Development", en: "Feature Development" },
  collaboration: { zh: "Project Collaboration", en: "Project Collaboration" },
  other: { zh: "Other", en: "Other" },
};
export default function ContactForm({ locale, contactEmail }: { locale: Locale; contactEmail?: string | null }) {
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending"); setError("");
    startProgress();
    const fd = new FormData(e.currentTarget);
    const body = Object.fromEntries(fd.entries());
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, consent: fd.get("consent") === "on" }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setStatus("error"); setError(data.error ?? t(locale, "failed")); return; }
      setStatus("ok");
    } catch { setStatus("error"); setError(t(locale, "failed")); } finally { doneProgress(); }
  }
  if (status === "ok") return <div className="card flex flex-col items-center gap-2 py-8 text-center text-sm" role="status"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok-soft text-2xl text-ok" aria-hidden>✓</span><p className="font-medium">{t(locale, "success")}</p></div>;
  return (
    <form onSubmit={onSubmit} className="card mt-8 space-y-4">
      {contactEmail ? <p className="text-sm text-muted">{locale === "zh-TW" ? `送出後，我會以 ${contactEmail} 回覆你。` : `I'll reply from ${contactEmail}.`}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">{t(locale, "name")}<input name="name" required maxLength={100} className="mt-1" /></label>
        <label className="text-sm font-medium">{t(locale, "email")}<input name="email" type="email" required maxLength={255} className="mt-1" /></label>
      </div>
      <label className="block text-sm font-medium">{t(locale, "type")}
        <select name="type" required className="mt-1">{TYPES.map((x) => (<option key={x} value={x}>{locale === "zh-TW" ? TYPE_LABEL[x].zh : TYPE_LABEL[x].en}</option>))}</select>
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-medium">{t(locale, "projectName")}<input name="projectName" maxLength={200} className="mt-1" /></label>
        <label className="text-sm font-medium">{t(locale, "budget")}<input name="budget" maxLength={100} className="mt-1" /></label>
        <label className="text-sm font-medium">{t(locale, "timeline")}<input name="timeline" maxLength={100} className="mt-1" /></label>
      </div>
      <label className="block text-sm font-medium">{t(locale, "details")}<textarea name="details" required minLength={10} maxLength={5000} rows={6} className="mt-1" /></label>
      {/* Honeypot — leave empty; bots fill it. Hidden from sighted users and screen readers. */}
      <div aria-hidden="true" className="hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2 py-2.5 text-sm text-muted"><input type="checkbox" name="consent" required className="mt-0.5 h-5 w-5 shrink-0" /><span>{t(locale, "consent")}</span></label>
      {status === "error" && <p className="text-sm text-danger" role="alert">{error}</p>}
      <button type="submit" disabled={status === "sending"} className="btn-primary disabled:opacity-60">{status === "sending" ? t(locale, "sending") : t(locale, "submit")}</button>
    </form>
  );
}
