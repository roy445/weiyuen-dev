"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";
export default function ProjectCreateForm({ locale = "zh-TW" }: { locale?: Locale }) {
  const [msg, setMsg] = useState("");
  const router = useRouter();
  const t = (key: string) => adminT(locale, key);
  const demoLabel = (v: string) => t(`common.demo.${v}`);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/admin/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: fd.get("slug"), status: fd.get("status"), titleZh: fd.get("titleZh"), titleEn: fd.get("titleEn"), summaryZh: fd.get("summaryZh"), featured: fd.get("featured") === "on", showOnHome: fd.get("showOnHome") === "on", demoStatus: fd.get("demoStatus"), demoStatusMessageZh: fd.get("demoStatusMessageZh"), demoStatusMessageEn: fd.get("demoStatusMessageEn"), techStack: String(fd.get("techStack") ?? "").split(",").map((s) => s.trim()).filter(Boolean) }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(data.error ?? t("common.createFailed")); return; }
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} className="card space-y-3">
      <h2 className="font-semibold">{t("projectForm.add")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{t("projectForm.slug")}<input name="slug" required pattern="[a-z0-9-]+" placeholder="studynova-ai" className="mt-1" /></label>
        <label className="text-sm">{t("projectForm.status")}<select name="status" className="mt-1"><option value="draft">{t("common.status.draft")}</option><option value="published">{t("common.status.published")}</option><option value="in_development">{t("common.status.inDevelopment")}</option><option value="paused">{t("common.status.paused")}</option><option value="archived">{t("common.status.archived")}</option></select></label>
        <label className="text-sm">{t("projectForm.titleZh")}<input name="titleZh" required maxLength={200} className="mt-1" /></label>
        <label className="text-sm">{t("projectForm.titleEn")}<input name="titleEn" maxLength={200} className="mt-1" /></label>
      </div>
      <label className="block text-sm">{t("projectForm.summaryZh")}<textarea name="summaryZh" rows={2} maxLength={2000} className="mt-1" /></label>
      <div className="rounded-2xl border border-line bg-[#FFF3E8] p-3">
        <p className="text-sm font-medium">{t("projectForm.demoTitle")}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{t("projectForm.demoNote")}</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">{t("projectForm.demoStatus")}<select name="demoStatus" defaultValue="online" className="mt-1"><option value="online">{demoLabel("online")}</option><option value="cooling">{demoLabel("cooling")}</option><option value="waking">{demoLabel("waking")}</option><option value="offline">{demoLabel("offline")}</option></select></label>
          <label className="text-sm">{t("projectForm.demoMsgZh")}<input name="demoStatusMessageZh" maxLength={500} placeholder={t("projectForm.demoMsgPlaceholder")} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.demoMsgEn")}<input name="demoStatusMessageEn" maxLength={500} placeholder={t("projectForm.demoMsgPlaceholder")} className="mt-1" /></label>
        </div>
      </div>
      <label className="block text-sm">{t("projectForm.techStack")}<input name="techStack" placeholder="Next.js, TypeScript" className="mt-1" /></label>
      <div className="flex gap-4 text-sm"><label className="flex items-center gap-1"><input type="checkbox" name="featured" className="!w-auto" /> {t("projectForm.featured")}</label><label className="flex items-center gap-1"><input type="checkbox" name="showOnHome" className="!w-auto" /> {t("projectForm.showOnHome")}</label></div>
      {msg && <p className="text-sm text-[#C2410C]" role="alert">{msg}</p>}
      <button className="btn-primary">{t("projectForm.create")}</button>
      <p className="text-xs text-muted">{t("projectForm.createNote")}</p>
    </form>
  );
}
