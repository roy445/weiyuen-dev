"use client";
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import Mascot from "@/components/Mascot";
import { MASCOT_NAME, MASCOT_NAME_EN } from "@/lib/mascot";
import OrderTerms from "@/components/OrderTerms";

type FormState = {
  clientName: string; clientEmail: string; projectType: "website" | "ai" | "other";
  projectTitle: string; description: string; requirements: string; referenceLinks: string;
  desiredDate: string; consent: boolean;
};

const EMPTY: FormState = {
  clientName: "", clientEmail: "", projectType: "website",
  projectTitle: "", description: "", requirements: "", referenceLinks: "",
  desiredDate: "", consent: false,
};

const TYPE_KEYS: Record<FormState["projectType"], string> = {
  website: "orderTypeWebsite", ai: "orderTypeAi", other: "orderTypeOther",
};

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium">{label}
      {children}
      {hint ? <span className="mt-1 block text-xs font-normal text-muted">{hint}</span> : null}
    </label>
  );
}

export default function OrderForm({ locale, token }: { locale: Locale; token: string }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState<"form" | "review" | "success">("form");
  const [form, setForm] = useState<FormState>(EMPTY);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [error, setError] = useState("");
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));
  const mascotName = locale === "zh-TW" ? MASCOT_NAME : MASCOT_NAME_EN;

  async function submit() {
    setStatus("sending"); setError("");
    try {
      const res = await fetch(`/api/order/${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, website: honeypot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setStatus("error"); setError(data.error ?? t(locale, "failed")); return; }
      setStep("success");
    } catch { setStatus("error"); setError(t(locale, "failed")); }
  }

  if (step === "success") {
    const inner = (
      <div className="card flex flex-col items-center gap-2 py-8 text-center" role="status">
        <Mascot variant="celebrating" size={120} locale={locale} />
        <p className="text-lg font-bold">{t(locale, "orderSuccessTitle")}</p>
        <p className="max-w-md text-sm leading-relaxed text-muted">{t(locale, "orderSuccessText")}</p>
        <p className="mt-2 text-xs text-muted">{mascotName}</p>
      </div>
    );
    if (reduce) return inner;
    return (
      <motion.div initial={{ opacity: 0, scale: 0.92, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 20 }}>
        {inner}
      </motion.div>
    );
  }

  if (step === "review") {
    const rows: [string, string][] = [
      [t(locale, "name"), form.clientName],
      [t(locale, "email"), form.clientEmail],
      [t(locale, "orderProjectType"), t(locale, TYPE_KEYS[form.projectType])],
      [t(locale, "orderProjectTitle"), form.projectTitle || "—"],
      [t(locale, "orderDescription"), form.description],
      [t(locale, "orderRequirements"), form.requirements || "—"],
      [t(locale, "orderReferenceLinks"), form.referenceLinks || "—"],
      [t(locale, "orderDesiredDate"), form.desiredDate || "—"],
    ];
    return (
      <>
        <div className="card mt-6">
          <h2 className="text-lg font-bold">{t(locale, "orderReviewTitle")}</h2>
          <p className="mt-1 text-sm text-muted">{t(locale, "orderReviewHint")}</p>
          <dl className="mt-4 space-y-3">
            {rows.map(([k, v]) => (
              <div key={k} className="border-b border-line pb-3 last:border-0 last:pb-0">
                <dt className="text-xs font-semibold text-muted">{k}</dt>
                <dd className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
          {status === "error" && <p className="mt-4 text-sm text-[#C2410C]" role="alert">{error}</p>}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button type="button" className="btn-secondary" onClick={() => setStep("form")}>{t(locale, "orderBackToEdit")}</button>
            <button type="button" disabled={status === "sending"} className="btn-primary disabled:opacity-60" onClick={submit}>
              {status === "sending" ? t(locale, "orderSubmitting") : t(locale, "orderConfirmSubmit")}
            </button>
          </div>
        </div>
        <OrderTerms locale={locale} />
      </>
    );
  }

  return (
    <form
      className="card mt-6 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        // Read the honeypot from the real form (bots fill it; humans never see it).
        setHoneypot(String(new FormData(e.currentTarget).get("website") ?? ""));
        setStep("review");
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t(locale, "name")}>
          <input name="clientName" required maxLength={100} value={form.clientName} onChange={(e) => set("clientName", e.target.value)} className="mt-1" />
        </Field>
        <Field label={t(locale, "email")}>
          <input name="clientEmail" type="email" required maxLength={255} value={form.clientEmail} onChange={(e) => set("clientEmail", e.target.value)} className="mt-1" />
        </Field>
      </div>
      <Field label={t(locale, "orderProjectType")}>
        <select value={form.projectType} onChange={(e) => set("projectType", e.target.value as FormState["projectType"])} className="mt-1">
          {(["website", "ai", "other"] as const).map((x) => (<option key={x} value={x}>{t(locale, TYPE_KEYS[x])}</option>))}
        </select>
      </Field>
      <Field label={t(locale, "orderProjectTitle")}>
        <input maxLength={200} value={form.projectTitle} onChange={(e) => set("projectTitle", e.target.value)} className="mt-1" />
      </Field>
      <Field label={t(locale, "orderDescription")} hint={t(locale, "orderDescriptionHint")}>
        <textarea required minLength={10} maxLength={5000} rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} className="mt-1" />
      </Field>
      <Field label={t(locale, "orderRequirements")} hint={t(locale, "orderRequirementsHint")}>
        <textarea maxLength={5000} rows={4} value={form.requirements} onChange={(e) => set("requirements", e.target.value)} className="mt-1" />
      </Field>
      <Field label={t(locale, "orderReferenceLinks")} hint={t(locale, "orderReferenceLinksHint")}>
        <textarea maxLength={2000} rows={3} value={form.referenceLinks} onChange={(e) => set("referenceLinks", e.target.value)} className="mt-1" placeholder="https://…" />
      </Field>
      <Field label={t(locale, "orderDesiredDate")}>
        <input type="date" value={form.desiredDate} onChange={(e) => set("desiredDate", e.target.value)} className="mt-1" />
      </Field>
      {/* Honeypot — leave empty; bots fill it. Hidden from sighted users and screen readers. */}
      <div aria-hidden="true" className="hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="flex items-start gap-2 py-1 text-sm text-muted">
        <input type="checkbox" required checked={form.consent} onChange={(e) => set("consent", e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{t(locale, "consent")}</span>
      </label>
      <button type="submit" className="btn-primary">{t(locale, "orderReviewTitle")}</button>
    </form>
  );
}
