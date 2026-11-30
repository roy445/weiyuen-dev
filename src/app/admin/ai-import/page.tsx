// Admin-only AI import: read a GitHub repo (via the server-side
// POST /api/admin/ai-import, which uses GITHUB_TOKEN when set) and propose
// a portfolio project DRAFT. Nothing here writes a project on its own —
// the admin reviews/edits the proposal, then clicks Create Draft, which calls
// the existing POST /api/admin/projects with status "draft". Nothing is
// ever auto-published, and no token or secret ever reaches this page.
"use client";
import { useEffect, useState } from "react";
import { ADMIN_LOCALE_COOKIE, adminT } from "@/lib/admin-dict";
import type { Locale } from "@/lib/i18n";

type Proposal = {
  name: string; slug: string; tagline: string; categorySlug: string;
  techTags: string[]; demoUrl: string; githubUrl: string; isPrivate: boolean;
  privateWarning: string | null; readmeExcerpt: string; language: string | null;
  updatedAt: string | null;
  duplicates: { slugExists: boolean; githubExists: boolean; checked: boolean };
};

const CATEGORIES = ["web", "ai", "app", "uiux", "tools", "experimental", "other"];

export default function AiImportPage() {
  const [locale, setLocale] = useState<Locale>("zh-TW");
  useEffect(() => {
    const match = new RegExp(`(?:^|;\\s*)${ADMIN_LOCALE_COOKIE}=([^;]+)`).exec(document.cookie);
    if (match?.[1] === "en") setLocale("en");
  }, []);
  const t = (key: string) => adminT(locale, key);
  const [owner, setOwner] = useState("roy445");
  const [repo, setRepo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [created, setCreated] = useState<{ id: string; slug: string } | null>(null);
  const [creating, setCreating] = useState(false);

  async function fetchProposal(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setProposal(null); setCreated(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ai-import", {
        method: "POST", headers: { "Content-Type": "application/json", "x-admin-locale": locale },
        body: JSON.stringify({ owner, repo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("ai.readFailed").replace("{STATUS}", String(res.status))); return; }
      setProposal(data.proposal);
    } catch {
      setError(t("ai.networkFailed"));
    } finally { setLoading(false); }
  }

  async function createDraft() {
    if (!proposal) return;
    setError(""); setCreating(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: proposal.slug, status: "draft", categorySlug: proposal.categorySlug,
          demoUrl: proposal.demoUrl || "", githubUrl: proposal.githubUrl || "",
          techStack: proposal.techTags,
          titleZh: proposal.name, titleEn: proposal.name,
          summaryZh: proposal.tagline || "", summaryEn: proposal.tagline || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? t("ai.createFailed").replace("{STATUS}", String(res.status))); return; }
      setCreated({ id: data.id, slug: proposal.slug });
    } catch {
      setError(t("ai.networkFailed"));
    } finally { setCreating(false); }
  }

  const set = (patch: Partial<Proposal>) => setProposal((p) => (p ? { ...p, ...patch } : p));
  return (
    <div>
      <h1 className="text-2xl font-bold">AI Import</h1>
      <p className="mt-1 text-sm text-muted">
        {t("ai.intro").split("GITHUB_TOKEN")[0]}<code>GITHUB_TOKEN</code>{t("ai.intro").split("GITHUB_TOKEN")[1]}
      </p>

      <form onSubmit={fetchProposal} className="card mt-6 space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{t("ai.owner")}
            <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="roy445" required />
          </label>
          <label className="text-sm">{t("ai.repoName")}
            <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="FLUXKIT" required />
          </label>
        </div>
        <button className="btn-primary" disabled={loading}>{loading ? t("ai.loading") : t("ai.fetch")}</button>
        {error && <p className="rounded-2xl border border-line bg-[#FFF3E8] p-3 text-sm text-[#9A3412]">{error}</p>}
      </form>

      {proposal && (
        <div className="card mt-6 space-y-4">
          <h2 className="font-semibold">{t("ai.proposalTitle")}</h2>
          {proposal.privateWarning && <p className="rounded-2xl border border-line bg-[#FFF3E8] p-3 text-sm text-[#9A3412]">{proposal.privateWarning}</p>}
          {proposal.duplicates.checked && (proposal.duplicates.slugExists || proposal.duplicates.githubExists) && (
            <p className="rounded-2xl border border-line bg-[#FFF3E8] p-3 text-sm text-[#9A3412]">
              {t("ai.duplicateNote")}{proposal.duplicates.slugExists ? t("ai.slugDup").replace("{SLUG}", proposal.slug) : ""}{proposal.duplicates.githubExists ? t("ai.githubDup") : ""}{t("ai.dupSuffix")}
            </p>
          )}
          {proposal.duplicates.checked === false && <p className="text-sm text-muted">{t("ai.dupUnchecked")}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">{t("ai.projectName")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.name} onChange={(e) => set({ name: e.target.value })} />
            </label>
            <label className="text-sm">{t("ai.slug")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.slug} onChange={(e) => set({ slug: e.target.value })} />
            </label>
            <label className="text-sm sm:col-span-2">{t("ai.tagline")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder={t("ai.taglinePlaceholder")} />
            </label>
            <label className="text-sm">{t("ai.category")}
              <select className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.categorySlug} onChange={(e) => set({ categorySlug: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-sm">{t("ai.techTags")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.techTags.join(", ")} onChange={(e) => set({ techTags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
            </label>
            <label className="text-sm">{t("ai.demoUrl")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.demoUrl} onChange={(e) => set({ demoUrl: e.target.value })} placeholder={t("ai.demoPlaceholder")} />
            </label>
            <label className="text-sm">{t("ai.githubUrl")}
              <input className="mt-1 w-full rounded-2xl border border-line bg-card px-3 py-2" value={proposal.githubUrl} onChange={(e) => set({ githubUrl: e.target.value })} placeholder={t("ai.githubPlaceholder")} />
            </label>
          </div>
          <p className="text-xs text-muted">
            {t("ai.metaLanguage")}{proposal.language ?? "—"} · {t("ai.metaUpdated")}{proposal.updatedAt ? new Date(proposal.updatedAt).toLocaleDateString(locale) : "—"} · {t("ai.metaStatus")}
          </p>
          {proposal.readmeExcerpt && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">{t("ai.readme")}</summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-2xl border border-line bg-[#FFF3E8] p-3 text-xs">{proposal.readmeExcerpt}</pre>
            </details>
          )}
          {created ? (
            <p className="rounded-2xl border border-line bg-[#FFF3E8] p-3 text-sm">
              {t("ai.createdPrefix")}<a className="font-medium underline" href={`/admin/projects/${created.id}/edit`}>{t("ai.createdEdit")}</a>{t("ai.createdMid")}<a className="font-medium underline" href="/admin/projects">{t("ai.createdList")}</a>{t("ai.createdSuffix")}
            </p>
          ) : (
            <button className="btn-primary" onClick={createDraft} disabled={creating}>{creating ? t("ai.creating") : t("ai.createDraft")}</button>
          )}
        </div>
      )}
    </div>
  );
}
