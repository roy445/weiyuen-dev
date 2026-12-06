import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";

// Empty state (redesign v2): dashed-border box with a minimal orange
// "W." mark and a single centred text block. No mascot.
export default function EmptyNote({ children }: { children: ReactNode; locale: Locale; season?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card px-5 py-8 text-center text-sm text-muted">
      <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent font-display text-lg font-bold text-onAccent" aria-hidden>W.</span>
      <div>{children}</div>
    </div>
  );
}
