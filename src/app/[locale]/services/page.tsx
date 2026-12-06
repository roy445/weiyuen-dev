import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import { getServices } from "@/lib/public-data";
import ServiceBlock from "@/components/ServiceBlock";
import PageHead from "@/components/PageHead";
export const dynamic = "force-dynamic";
export default async function ServicesPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const services = await getServices(locale);
  return (
    <div>
      <PageHead kicker="Services" title={t(locale, "services")} watermark="Services" intro={t(locale, "servicesIntro")} />
      <div className="mx-auto max-w-site px-4 pb-16 pt-10 sm:px-6">
        <ServiceBlock services={services} locale={locale} noServicesText={t(locale, "noServices")} />
      </div>
    </div>
  );
}
