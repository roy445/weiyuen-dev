import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getServices, getEffectiveTheme } from "@/lib/public-data";
import ServiceBlock from "@/components/ServiceBlock";
export const dynamic = "force-dynamic";
export default async function ServicesPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const [services, themeInfo] = await Promise.all([getServices(locale), getEffectiveTheme()]);
  const { theme } = themeInfo;
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">{t(locale, "services")}</p>
      <h1 className="font-display mt-3 text-4xl font-bold sm:text-5xl">{t(locale, "services")}</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">{t(locale, "servicesIntro")}</p>
      <div className="mt-8"><ServiceBlock services={services} locale={locale} noServicesText={t(locale, "noServices")} season={theme} /></div>
    </div>
  );
}
