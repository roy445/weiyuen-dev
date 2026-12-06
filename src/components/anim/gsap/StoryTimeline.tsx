// StoryTimeline — v8 item (12), behan-portfolio fold-in.
// GSAP ScrollTrigger timeline storytelling for the Timeline /
// ActivityGrid section: ONE scrubbed timeline drives the whole section
// as you scroll — an amber progress spine grows down the section while
// the entries (timeline items, then the lit activity days) arrive in
// sequence. Same constraints as TimelineScrub: UNPINNED, translate-only,
// native scroll is only read, never taken over; no ScrollSmoother, no
// Lenis. Reduced motion: no timeline at all, the section renders
// statically (matchMedia "(prefers-reduced-motion: no-preference)");
/// no JS: the markup is untouched, fully visible.
//
// MOUNT CONTRACT (the coordinator owns the markup): wrap ONLY the
// Timeline + ActivityGrid grid on the home page. The timeline targets
// `ol > li` (Timeline entries) and `[role="grid"] a` (ActivityGrid lit
// publish-day cells) inside this wrapper — those selectors match the
// components as they exist today; if their markup changes, update the
// selectors here. The spine is decorative (aria-hidden) and sits at the
// wrapper's left edge.
"use client";
import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function StoryTimeline({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const spineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const scope = scopeRef.current;
        if (!scope) return;
        const items = gsap.utils.toArray<HTMLElement>("ol > li, [role='grid'] a", scope);
        const tl = gsap.timeline({
          scrollTrigger: { trigger: scope, start: "top 80%", end: "bottom 60%", scrub: 0.6 },
        });
        tl.fromTo(spineRef.current, { scaleY: 0 }, { scaleY: 1, ease: "none" }, 0);
        if (items.length > 0) {
          tl.fromTo(items, { y: 20, opacity: 0 }, { y: 0, opacity: 1, ease: "none", stagger: 0.15 }, 0);
        }
      });
      return () => mm.revert();
    },
    { scope: scopeRef }
  );

  return (
    <div ref={scopeRef} className={`relative ${className ?? ""}`}>
      <div
        ref={spineRef}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 top-0 w-px origin-top bg-accent/70"
      />
      {children}
    </div>
  );
}
