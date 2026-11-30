import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { CATEGORY_LABEL } from "@/lib/utils";
import { DemoStatusBadge, DemoStatusNote, isDemoStatus } from "@/components/DemoStatus";
import { SleepingMini } from "@/components/Mascot";

export type PublicProject = {
  slug: string; status: string; coverImageUrl: string | null; techStack: string[] | null;
  categorySlug: string | null; title: string; summary: string | null;
  demoUrl?: string | null; demoStatus?: string; demoStatusMessageZh?: string | null; demoStatusMessageEn?: string | null;
};
export default function ProjectCard({ p, locale }: { p: PublicProject; locale: Locale }) {
  const cat = p.categorySlug ? CATEGORY_LABEL[p.categorySlug] : null;
  return (
    <article className="card group overflow-hidden p-0 transition duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-pop">
      <Link href={`/${locale}/projects/${p.slug}`} className="block">
        <div className="relative aspect-[16/9] overflow-hidden bg-[#FFF1D6]">
          {p.coverImageUrl ? (
            <Image src={p.coverImageUrl} alt={p.title} fill className="object-cover transition duration-500 ease-out group-hover:scale-[1.06]" sizes="(max-width: 768px) 100vw, 33vw" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted">{p.title}</div>
          )}
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-accent">{cat ? (locale === "zh-TW" ? cat.zh : cat.en) : ""}</span>
            {p.status === "in_development" && <span className="rounded-full bg-[#FFF1D6] px-2 py-0.5 text-xs text-muted">{locale === "zh-TW" ? "開發中" : "In Development"}</span>}
            <ArrowUpRight size={16} className="text-muted transition group-hover:text-accent" />
          </div>
          <h3 className="mt-2 text-lg font-semibold leading-snug">{p.title}</h3>
          {p.summary && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{p.summary}</p>}
          {p.demoUrl && isDemoStatus(p.demoStatus) && p.demoStatus !== "online" ? (
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <DemoStatusBadge status={p.demoStatus} locale={locale} />
                {(p.demoStatus === "cooling" || p.demoStatus === "waking") && <SleepingMini size={28} locale={locale} />}
              </div>
              <DemoStatusNote status={p.demoStatus} locale={locale} messageZh={p.demoStatusMessageZh ?? null} messageEn={p.demoStatusMessageEn ?? null} />
            </div>
          ) : null}
          {p.techStack?.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">{p.techStack.slice(0, 5).map((tag) => (<span key={tag} className="rounded-full border border-line bg-paper px-2 py-0.5 text-xs text-muted">{tag}</span>))}</div>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
