"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";

export type ProjectEditInitial = {
  id: string;
  slug: string;
  status: string;
  categorySlug: string;
  sortOrder: number;
  featured: boolean;
  showOnHome: boolean;
  isPublicWhenInDevelopment: boolean;
  coverImageUrl: string;
  demoUrl: string;
  demoStatus: string;
  demoStatusMessageZh: string;
  demoStatusMessageEn: string;
  githubUrl: string;
  videoUrl: string;
  techStack: string;
  tags: string;
  imagesText: string;
  seoTitle: string;
  seoDescription: string;
  titleZh: string; subtitleZh: string; summaryZh: string;
  titleEn: string; subtitleEn: string; summaryEn: string;
  backgroundZh: string; problemZh: string; purposeZh: string; featuresZh: string;
  myRoleZh: string; processZh: string; outcomeZh: string;
  backgroundEn: string; problemEn: string; purposeEn: string; featuresEn: string;
  myRoleEn: string; processEn: string; outcomeEn: string;
};

const STATUS_KEYS: Record<string, string> = {
  draft: "common.status.draft",
  published: "common.status.published",
  in_development: "common.status.inDevelopment",
  paused: "common.status.paused",
  archived: "common.status.archived",
};

const LONG_FIELDS: { name: string; labelZh: string; labelEn: string }[] = [
  { name: "background", labelZh: "專案背景", labelEn: "Background" },
  { name: "problem", labelZh: "解決的問題", labelEn: "Problem" },
  { name: "purpose", labelZh: "開發目的", labelEn: "Purpose" },
  { name: "features", labelZh: "功能說明", labelEn: "Features" },
  { name: "myRole", labelZh: "我負責的工作", labelEn: "My Role" },
  { name: "process", labelZh: "開發過程", labelEn: "Process" },
  { name: "outcome", labelZh: "開發成果", labelEn: "Outcome" },
];

export default function ProjectEditForm({ initial, categories, locale = "zh-TW" }: { initial: ProjectEditInitial; categories: { slug: string; nameZh: string }[]; locale?: Locale }) {
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const t = (key: string) => adminT(locale, key);
  const demoLabel = (v: string) => t(`common.demo.${v}`);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(""); setSaving(true);
    const fd = new FormData(e.currentTarget);
    const str = (name: string) => String(fd.get(name) ?? "");
    const images = str("imagesText").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const [url, ...rest] = line.split("|");
      return { url: url.trim(), altText: rest.join("|").trim() };
    });
    const body = {
      id: initial.id,
      slug: str("slug"),
      status: str("status"),
      categorySlug: str("categorySlug"),
      sortOrder: Number(str("sortOrder") || 0),
      featured: fd.get("featured") === "on",
      showOnHome: fd.get("showOnHome") === "on",
      isPublicWhenInDevelopment: fd.get("isPublicWhenInDevelopment") === "on",
      coverImageUrl: str("coverImageUrl"),
      demoUrl: str("demoUrl"), demoStatus: str("demoStatus"), demoStatusMessageZh: str("demoStatusMessageZh"), demoStatusMessageEn: str("demoStatusMessageEn"),
      githubUrl: str("githubUrl"), videoUrl: str("videoUrl"),
      techStack: str("techStack").split(",").map((s) => s.trim()).filter(Boolean),
      tags: str("tags").split(",").map((s) => s.trim()).filter(Boolean),
      images,
      seoTitle: str("seoTitle"), seoDescription: str("seoDescription"),
      titleZh: str("titleZh"), subtitleZh: str("subtitleZh"), summaryZh: str("summaryZh"),
      titleEn: str("titleEn"), subtitleEn: str("subtitleEn"), summaryEn: str("summaryEn"),
      backgroundZh: str("backgroundZh"), problemZh: str("problemZh"), purposeZh: str("purposeZh"),
      featuresZh: str("featuresZh"), myRoleZh: str("myRoleZh"), processZh: str("processZh"), outcomeZh: str("outcomeZh"),
      backgroundEn: str("backgroundEn"), problemEn: str("problemEn"), purposeEn: str("purposeEn"),
      featuresEn: str("featuresEn"), myRoleEn: str("myRoleEn"), processEn: str("processEn"), outcomeEn: str("outcomeEn"),
    };
    const res = await fetch("/api/admin/projects", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) { setMsg(data.error ?? t("projectForm.saveFailed")); return; }
    router.push("/admin/projects");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.basic")}</h2>
        {initial.status === "draft" && <p className="text-sm text-muted">{t("projectForm.draftNote")}</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{t("projectForm.slug")}<input name="slug" required pattern="[a-z0-9-]+" defaultValue={initial.slug} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.status")}<select name="status" defaultValue={initial.status} className="mt-1">{Object.keys(STATUS_KEYS).map((v) => (<option key={v} value={v}>{t(STATUS_KEYS[v])}</option>))}</select></label>
          <label className="text-sm">{t("projectForm.category")}<select name="categorySlug" defaultValue={initial.categorySlug} className="mt-1"><option value="">{t("projectForm.noCategory")}</option>{categories.map((c) => (<option key={c.slug} value={c.slug}>{c.nameZh}</option>))}</select></label>
          <label className="text-sm">{t("projectForm.sortOrder")}<input name="sortOrder" type="number" min={0} defaultValue={initial.sortOrder} className="mt-1" /></label>
        </div>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-1"><input type="checkbox" name="featured" defaultChecked={initial.featured} className="!w-auto" /> {t("projectForm.featured")}</label>
          <label className="flex items-center gap-1"><input type="checkbox" name="showOnHome" defaultChecked={initial.showOnHome} className="!w-auto" /> {t("projectForm.showOnHome")}</label>
          <label className="flex items-center gap-1"><input type="checkbox" name="isPublicWhenInDevelopment" defaultChecked={initial.isPublicWhenInDevelopment} className="!w-auto" /> {t("projectForm.publicInDev")}</label>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.titles")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{t("projectForm.titleZh")}<input name="titleZh" required maxLength={200} defaultValue={initial.titleZh} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.titleEn")}<input name="titleEn" maxLength={200} defaultValue={initial.titleEn} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.subtitleZh")}<input name="subtitleZh" maxLength={500} defaultValue={initial.subtitleZh} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.subtitleEn")}<input name="subtitleEn" maxLength={500} defaultValue={initial.subtitleEn} className="mt-1" /></label>
        </div>
        <label className="block text-sm">{t("projectForm.summaryZh")}<textarea name="summaryZh" rows={2} maxLength={2000} defaultValue={initial.summaryZh} className="mt-1" /></label>
        <label className="block text-sm">{t("projectForm.summaryEn")}<textarea name="summaryEn" rows={2} maxLength={2000} defaultValue={initial.summaryEn} className="mt-1" /></label>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.detailsZh")}</h2>
        {LONG_FIELDS.map((f) => (
          <label key={f.name} className="block text-sm">{locale === "en" ? `${f.labelEn} (Chinese)` : f.labelZh}<textarea name={`${f.name}Zh`} rows={3} defaultValue={initial[`${f.name}Zh` as keyof ProjectEditInitial] as string} className="mt-1" /></label>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.detailsEn")}</h2>
        <p className="text-xs text-muted">{t("projectForm.detailsEnNote")}</p>
        {LONG_FIELDS.map((f) => (
          <label key={f.name} className="block text-sm">{f.labelEn}<textarea name={`${f.name}En`} rows={3} defaultValue={initial[`${f.name}En` as keyof ProjectEditInitial] as string} className="mt-1" /></label>
        ))}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.links")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{t("projectForm.coverImage")}<input name="coverImageUrl" type="url" defaultValue={initial.coverImageUrl} placeholder="https://…" className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.demoUrl")}<input name="demoUrl" type="url" defaultValue={initial.demoUrl} placeholder="https://…" className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.githubUrl")}<input name="githubUrl" type="url" defaultValue={initial.githubUrl} placeholder="https://github.com/…" className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.videoUrl")}<input name="videoUrl" type="url" defaultValue={initial.videoUrl} placeholder="https://…" className="mt-1" /></label>
        </div>
        <label className="block text-sm">{t("projectForm.images")}
          <textarea name="imagesText" rows={3} defaultValue={initial.imagesText} placeholder={t("projectForm.imagesPlaceholder")} className="mt-1" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{t("projectForm.techStack")}<input name="techStack" defaultValue={initial.techStack} placeholder="Next.js, TypeScript" className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.tags")}<input name="tags" defaultValue={initial.tags} placeholder={locale === "en" ? "AI, Learning Platform" : "AI, 學習平台"} className="mt-1" /></label>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.demoTitle")}</h2>
        <p className="text-xs leading-relaxed text-muted">{t("projectForm.demoNote")}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">{t("projectForm.demoStatus")}<select name="demoStatus" defaultValue={initial.demoStatus || "online"} className="mt-1">
            <option value="online">{demoLabel("online")}</option>
            <option value="cooling">{demoLabel("cooling")}</option>
            <option value="waking">{demoLabel("waking")}</option>
            <option value="offline">{demoLabel("offline")}</option>
          </select></label>
          <label className="text-sm">{t("projectForm.demoMsgZh")}<input name="demoStatusMessageZh" maxLength={500} defaultValue={initial.demoStatusMessageZh} placeholder={t("projectForm.demoMsgPlaceholder")} className="mt-1" /></label>
          <label className="text-sm">{t("projectForm.demoMsgEn")}<input name="demoStatusMessageEn" maxLength={500} defaultValue={initial.demoStatusMessageEn} placeholder={t("projectForm.demoMsgPlaceholder")} className="mt-1" /></label>
        </div>
        <p className="text-xs text-muted">{t("projectForm.demoExplain")}</p>
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">{t("projectForm.seo")}</h2>
        <label className="block text-sm">{t("projectForm.seoTitle")}<input name="seoTitle" maxLength={200} defaultValue={initial.seoTitle} className="mt-1" /></label>
        <label className="block text-sm">{t("projectForm.seoDescription")}<textarea name="seoDescription" rows={2} maxLength={2000} defaultValue={initial.seoDescription} className="mt-1" /></label>
      </section>

      {msg && <p className="text-sm text-[#C2410C]" role="alert">{msg}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? t("projectForm.saving") : t("projectForm.save")}</button>
        <Link href="/admin/projects" className="btn-secondary">{t("projectForm.cancel")}</Link>
        <Link href={`/zh-TW/projects/${initial.slug}`} target="_blank" className="btn-secondary">{t("projectForm.previewPublic")}</Link>
      </div>
    </form>
  );
}
