import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";
import EmptyNote from "@/components/EmptyNote";

export type ServiceItem = {
  id: string | number; imageUrl?: string | null; title: string;
  description?: string | null; details?: string | null;
};

// Service cards (redesign v2): image on top when present, title,
// description, details, and an accent CTA button to the contact page
// (dark text on the bright accent). The repo schema has no
// includes/audience columns, so those sections are omitted rather than
// invented (see the parity change list).
// (Redesign v8: each card enters with a magicui BlurFade, staggered 90ms.)
// Note: no "use client" here — BlurFade is itself a client component,
// so this server component can render it directly.
import { BlurFade } from "@/components/anim/magicui/BlurFade";
export default function ServiceBlock({ services, locale, noServicesText }: { services: ServiceItem[]; locale: Locale; noServicesText: string }) {
  if (services.length === 0) return <EmptyNote locale={locale}>{noServicesText}</EmptyNote>;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {services.map((s, i) => (
        <BlurFade key={s.id} delay={i * 90}>
        <article className="lift shine overflow-hidden rounded-2xl border border-line bg-card">
          {s.imageUrl ? (
            <div className="relative aspect-[16/7] w-full overflow-hidden">
              <Image src={s.imageUrl} alt={s.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
            </div>
          ) : null}
          <div className="p-5">
            <h3 className="font-display text-lg font-bold tracking-tight">{s.title}</h3>
            {s.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p> : null}
            {s.details ? <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed">{s.details}</p> : null}
            <Link
              href={`/${locale}/contact`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-onAccent transition hover:opacity-90"
            >
              {t(locale, "serviceCta")} <ArrowUpRight size={15} />
            </Link>
          </div>
        </article>
        </BlurFade>
      ))}
    </div>
  );
}
