import type { ReactNode } from "react";
import Mascot from "@/components/Mascot";
import type { Locale } from "@/lib/i18n";
import type { ThemeId } from "@/lib/theme";

// Empty state (DEMO preview style): dashed-border rounded-xl box with a
// sleeping 阿狐 and a single centred text block.
export default function EmptyNote({ children, locale, season = "cute" }: { children: ReactNode; locale: Locale; season?: ThemeId }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-card px-5 py-8 text-center text-sm text-muted">
      <span className="mx-auto mb-3 block w-20">
        <Mascot variant="sleeping" season={season} size={80} locale={locale} interactive={false} className="h-auto w-full" />
      </span>
      <div>{children}</div>
    </div>
  );
}
