import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n";
import PageHead from "@/components/PageHead";
import { getSettingLocalized } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function PrivacyPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  // The custom policy is stored per-locale (valueZh / valueEn); an English
  // page never shows the Chinese policy text — it falls back to the default
  // English text below when no English policy is saved.
  const policy = await getSettingLocalized("privacy_policy", locale);
  const zh = locale === "zh-TW";
  return (
    <div>
      <PageHead kicker="Privacy" title={zh ? "隱私權政策" : "Privacy Policy"} watermark="Privacy" />
      <div className="mx-auto max-w-site px-4 pb-16 pt-10 sm:px-6">
        <div className="space-y-4 text-sm leading-relaxed text-muted">
          {policy ? <p className="whitespace-pre-line break-words text-ink">{policy}</p> : <>
            <p>{zh ? "本網站僅在你主動透過聯絡表單提交合作需求時，蒐集你提供的姓名、電子郵件及需求內容，僅用於回覆本次合作需求，不會用於廣告或分享給第三方。" : "This site only collects the name, email, and details you voluntarily submit through the contact form, solely to reply to your cooperation request. It is never used for advertising or shared with third parties."}</p>
            <p>{zh ? "本站使用第一方、匿名的頁面瀏覽統計（不使用第三方追蹤器、不做瀏覽器指紋識別），僅用於了解哪些作品較常被瀏覽。" : "The site uses first-party, anonymous page-view statistics (no third-party tracker, no browser fingerprinting) only to understand which projects are viewed most."}</p>
            <p>{zh ? "你可以隨時透過聯絡表單要求刪除你提交的聯絡資料。" : "You may request deletion of your submitted contact data at any time via the contact form."}</p>
          </>}
        </div>
      </div>
    </div>
  );
}
