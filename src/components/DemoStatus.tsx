import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";

// Per-project demo-link status badge + note (shared by ProjectCard and the
// project detail page). Only rendered when the project actually has a demo
// URL — no demo URL means no badge, never an invented link.
// Statuses: online 正常 / cooling 冷卻中 / waking 喚醒中 / offline 暫時離線.
// A custom message set by the admin in either language wins over the default
// note; otherwise the default note for the visitor's language is shown.
// Badge styles (redesign v2): online = ok green with a pulsing dot,
// cooling = warn amber with a pulsing dot, waking = accent with a pulsing
// dot, offline = muted surface with a still dot. All colors are theme
// tokens (globals.css), so the badges recolor with the dark themes.
export type DemoStatusValue = "online" | "cooling" | "waking" | "offline";
export function isDemoStatus(v: string | null | undefined): v is DemoStatusValue {
  return v === "online" || v === "cooling" || v === "waking" || v === "offline";
}

const BADGE_CLASS: Record<DemoStatusValue, string> = {
  online: "bg-ok-soft text-ok",
  cooling: "bg-warn-soft text-warn",
  waking: "bg-accent-soft text-accent",
  offline: "bg-surface text-muted",
};
const DOT_CLASS: Record<DemoStatusValue, string> = {
  online: "pulse-dot-ok bg-ok",
  cooling: "pulse-dot bg-warn",
  waking: "pulse-dot-accent bg-accent",
  offline: "bg-muted",
};

export function demoStatusLabel(locale: Locale, status: DemoStatusValue): string {
  return t(locale, status === "online" ? "demoBadgeOnline" : status === "cooling" ? "demoBadgeCooling" : status === "waking" ? "demoBadgeWaking" : "demoBadgeOffline");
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
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_CLASS[status]}`} aria-hidden="true" />
      {demoStatusLabel(locale, status)}
    </span>
  );
}

export function DemoStatusNote({ status, locale, messageZh, messageEn }: { status: DemoStatusValue; locale: Locale; messageZh: string | null; messageEn: string | null }) {
  const note = demoStatusNote(locale, status, messageZh, messageEn);
  if (!note) return null;
  return <p className="mt-3 max-w-xl rounded-lg bg-surface px-4 py-2.5 text-sm leading-relaxed text-muted">{note}</p>;
}

/** Project publication status chip (DEMO preview style): every visible
 *  status gets the same accent-soft pill. Drafts/archived projects are
 *  never public, so they never reach this badge. */
export function StatusBadge({ status, locale }: { status: string; locale: Locale }) {
  const label =
    status === "published" ? t(locale, "statusPublished") :
    status === "in_development" ? t(locale, "statusInDev") :
    status === "paused" ? t(locale, "statusPaused") : status;
  return (
    <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
      {label}
    </span>
  );
}
