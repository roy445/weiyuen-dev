// SplitHeadline — v8 item (6), GSAP SplitText.
// A second headline treatment for the About page: the heading splits
// into words (or chars) and each rises out of a mask, staggered.
// SplitText is part of the free npm package (verified in the installed
// gsap 3.15.1: node_modules/gsap/SplitText.js ships under the
// "no-charge" standard license; GSAP 3.13+ made all plugins free).
//
// The full text is in the DOM from the first paint; the split only
// exists while the entrance runs — on complete the split is reverted so
// the title returns to plain text (the tamle.site pattern noted in
// batch3a), and it is also reverted on unmount. Under
// prefers-reduced-motion no split is ever created: plain heading.
"use client";
import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, SplitText);

export function SplitHeadline({
  text,
  className,
  as: Tag = "h2",
  type = "words",
  staggerMs = 60,
}: {
  text: string;
  className?: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  /** Split into words (default) or chars. */
  type?: "words" | "chars";
  /** Gap between units, in ms. */
  staggerMs?: number;
}) {
  const elRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = elRef.current;
        if (!el) return;
        const split = new SplitText(el, {
          type,
          mask: type === "words" ? "words" : "chars",
        });
        const units = type === "words" ? split.words : split.chars;
        gsap.fromTo(
          units,
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 0.7,
            ease: "power3.out",
            stagger: staggerMs / 1000,
            onComplete: () => {
              if (split.isSplit) split.revert();
            },
          }
        );
        return () => {
          if (split.isSplit) split.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: elRef }
  );

  return (
    <Tag ref={elRef as never} className={className}>
      {text}
    </Tag>
  );
}
