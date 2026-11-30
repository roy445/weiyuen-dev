import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

// Per-project demo-link status badge + note (shared by ProjectCard and the
// project detail page). Only rendered when the project actually has a demo
// URL — no demo URL means no badge, never an invented link.
// Statuses: online 正常 / cooling 冷卻中 / waking 喚醒中 / offline 暫時離線.
// A custom message set by the admin in either language wins over the default
// note; otherwise the default note for the visitor's language is shown.
export type DemoStatusValue = "online" | "cooling" | "waking" | "offline";
export function isDemoStatus(v: string | null | undefined): v is DemoStatusValue {
  return v === "online" || v === "cooling" || v === "waking" || v === "offline";
}

const BADGE_CLASS: Record<DemoStatusValue, string> = {
  online: "bg-mint-soft text-[#3F7D5A]",
  cooling: "bg-butter-soft text-[#8A6D1B]",
  waking: "bg-[#FFF0C2] text-[#8A5A00]",
  offline: "bg-tang-soft text-[#9A3412]",
};
const DOT_CLASS: Record<DemoStatusValue, string> = {
  online: "bg-[#5FA87C]",
  cooling: "bg-[#D9A62E]",
  waking: "bg-[#FF9F1C]",
  offline: "bg-[#EA7A28]",
};

export function demoStatusLabel(locale: Locale, status: DemoStatusValue): string {
  return t(locale, status === "online" ? "demoStatusOnline" : status === "cooling" ? "demoStatusCooling" : status === "waking" ? "demoStatusWaking" : "demoStatusOffline");
}

export function demoStatusNote(locale: Locale, status: DemoStatusValue, messageZh: string | null, messageEn: string | null): string | null {
  if (status === "online") return null;
  // Strictly per-locale: an English page must never fall back to a Chinese
  // custom message (and vice versa) — fall back to the default note instead.
  const custom = locale === "zh-TW" ? messageZh : messageEn;
  if (custom) return custom;
  return t(locale, status === "cooling" ? "demoCoolingNote" : status === "waking" ? "demoWakingNote" : "demoOfflineNote");
}

export function DemoStatusBadge({ status, locale }: { status: DemoStatusValue; locale: Locale }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_CLASS[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[status]}`} />
      {demoStatusLabel(locale, status)}
    </span>
  );
}

export function DemoStatusNote({ status, locale, messageZh, messageEn }: { status: DemoStatusValue; locale: Locale; messageZh: string | null; messageEn: string | null }) {
  const note = demoStatusNote(locale, status, messageZh, messageEn);
  if (!note) return null;
  return <p className="mt-2 text-xs leading-relaxed text-muted">{note}</p>;
}
