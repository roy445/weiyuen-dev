import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import ContactForm from "@/components/ContactForm";
import PageHead from "@/components/PageHead";
import { getSetting } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function ContactPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  // Public contact email comes from site_settings (seeded default, editable in /admin/settings).
  const contactEmail = await getSetting("contact_email");
  return (
    <div>
      <PageHead kicker="Contact" title={t(locale, "contactTitle")} watermark="Contact" intro={t(locale, "contactIntro")} />
      <div className="mx-auto max-w-site px-4 pb-16 pt-2 sm:px-6">
        <ContactForm locale={locale} contactEmail={contactEmail} />
      </div>
    </div>
  );
}
