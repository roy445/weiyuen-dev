import { DecodeText, Reveal } from "@/components/motion";

// Shared inner-page head (redesign v2, type v3): faint uppercase English
// watermark behind the section, a decode/scramble H1, and the intro line.
// Used by about / projects / project detail / skills / services / contact
// / privacy so every page shares one design language. The H1 is the
// extra-bold grotesque (Archivo 900 / Noto Sans TC 900), white, tight.
export default function PageHead({ kicker, title, watermark, intro }: { kicker: string; title: string; watermark: string; intro?: string }) {
  return (
    <div className="relative overflow-hidden pt-24 sm:pt-28">
      <span aria-hidden className="watermark pointer-events-none absolute -top-1 left-0 select-none whitespace-nowrap font-display text-[17vw] font-black uppercase leading-none sm:text-[8.5rem]">{watermark}</span>
      <div className="relative mx-auto max-w-site px-4 sm:px-6">
        <Reveal><p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{kicker}</p></Reveal>
        <DecodeText as="h1" text={title} className="mt-3 font-display text-5xl font-black tracking-[-0.03em] sm:text-6xl" />
        {intro ? <p className="mt-3 max-w-2xl leading-relaxed text-muted">{intro}</p> : null}
      </div>
    </div>
  );
}
