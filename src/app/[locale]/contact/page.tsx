import { notFound } from "next/navigation";
import { isLocale, t, type Locale } from "@/lib/i18n";
import ContactForm from "@/components/ContactForm";
import { getSetting } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function ContactPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  // Public contact email comes from site_settings (seeded default, editable in /admin/settings).
  const contactEmail = await getSetting("contact_email");
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold">{t(locale, "contactTitle")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t(locale, "contactIntro")}</p>
      <ContactForm locale={locale} contactEmail={contactEmail} />
    </div>
  );
}
