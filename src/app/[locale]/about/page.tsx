import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/lib/i18n";
import { getAbout, getSetting } from "@/lib/public-data";
export const dynamic = "force-dynamic";
export default async function AboutPage({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale as Locale;
  const about = await getAbout(locale);
  const [githubUrl] = await Promise.all([getSetting("github_url")]);
  const hasContent = about.bio || about.philosophy || about.vision;
  return (
    <div className="mx-auto max-w-site px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-bold">{locale === "zh-TW" ? "關於我" : "About Me"}</h1>
      {about.title ? <p className="mt-2 text-accent">{about.title}</p> : null}
      {!hasContent ? (
        <div className="card mt-8 text-sm leading-relaxed text-muted">
          {locale === "zh-TW" ? "個人介紹尚未發布。管理員可以在後台「About Me」填寫後再公開顯示，這裡不會顯示未經確認的學歷或經歷。" : "This introduction has not been published yet. It will appear here once the site owner adds it in the admin panel — no unverified background is shown."}
        </div>
      ) : (
        <>
          <div className="mt-8 space-y-8">
            {about.bio ? <section><h2 className="text-lg font-semibold">{locale === "zh-TW" ? "自我介紹" : "Introduction"}</h2><p className="mt-2 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.bio}</p></section> : null}
            {about.philosophy ? <section><h2 className="text-lg font-semibold">{locale === "zh-TW" ? "開發理念" : "Philosophy"}</h2><p className="mt-2 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.philosophy}</p></section> : null}
            {about.vision ? <section><h2 className="text-lg font-semibold">{locale === "zh-TW" ? "未來願景" : "Vision"}</h2><p className="mt-2 whitespace-pre-line break-words text-base leading-relaxed text-muted">{about.vision}</p></section> : null}
          </div>
          <p className="mt-10 text-center text-lg font-bold text-accent">Think beyond. Build your ideas.</p>
        </>
      )}
      {githubUrl ? <a href={githubUrl} target="_blank" rel="noreferrer" className="btn-secondary mt-10">GitHub →</a> : null}
    </div>
  );
}
