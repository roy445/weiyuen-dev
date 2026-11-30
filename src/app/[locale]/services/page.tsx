import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getServices } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function ServicesPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const services = await getServices(locale);
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold">{t(locale, "services")}</h1>
      {services.length === 0 ? <div className="card mt-8 text-center text-sm text-muted">{t(locale, "noServices")}</div> : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map((s) => (
          <article key={s.id} className="card"><h2 className="text-lg font-semibold">{s.title}</h2>{s.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p> : null}{s.details ? <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-muted">{s.details}</p> : null}<Link href={`/${locale}/contact`} className="mt-4 inline-block text-sm font-medium text-accent hover:underline">{t(locale, "contactMe")} →</Link></article>
        ))}</div>
      )}
    </div>
  );
}
