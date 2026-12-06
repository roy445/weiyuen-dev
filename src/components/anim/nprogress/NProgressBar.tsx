// NProgressBar — rstacruz/nprogress (MIT), wired to the Next.js 14
// App Router (2026-12-06, v8 animation batch).
//
// The site had NO loading cue at all: this is the one honest progress
// indicator — a thin amber trickle bar. It never shows a percentage
// (nprogress trickles in small random increments while waiting, then
// completes), so nothing is invented.
//
// Wiring (App Router has no router events, so this is manual):
//   - START: document click delegation in the CAPTURE phase. A plain
//     left-click on a same-origin <a> that would actually navigate
//     (not a new tab, not a download, not a hash-only jump, not the
//     same URL) calls NProgress.start(). Capture phase is REQUIRED:
//     Next.js <Link> calls preventDefault() in its own handler, which
//     runs before a bubble-phase document listener ever sees the
//     event (verified 2026-12-06: defaultPrevented is false at
//     capture, true at bubble on document) — a bubble listener never
//     fires for client-side navigation. This covers every <Link> in
//     the site's nav.
//   - DONE: usePathname + useSearchParams change after navigation.
//     useSearchParams() requires a Suspense boundary, so the hook
//     lives in <NavigationEvents>, wrapped in <Suspense> below.
//   - FORM: ContactForm calls the exported startProgress() /
//     doneProgress() around its fetch (see the integration snippet in
//     the v8 report / the JSDoc on those helpers).
//
// Placement: fixed at the very top of the viewport (top: 0, 2px,
// #D9A441, z-index 80). The nav is a FLOATING sticky pill
// (sticky top-3, z-40 in Nav.tsx), so the bar sits in the 12px gap
// above it and never overlaps it — the standard nprogress placement,
// and it needs no JS measurement of the nav's variable height. The
// ScrollProgress bar (motion.tsx, z-70, also top-0) shrinks to zero
// width on navigation because scroll resets to the top, so the two
// bars do not visibly collide. Change BAR_TOP_PX below if the
// coordinator ever wants the bar elsewhere.
//
// Styling: nprogress ships its own nprogress.css, but global CSS may
// only be imported from the root layout (which this batch must not
// edit), so the bar's CSS lives in the <style> tag below — same
// rules as upstream, recolored amber, spinner rules omitted (the
// spinner is disabled in configure()).
//
// Reduced motion: the component renders nothing when reduced motion
// is on, and startProgress()/doneProgress() are live no-ops for
// reduced-motion users (checked via matchMedia at call time).
// No new dependency: nprogress ^0.2.0 + @types/nprogress ^0.2.3
// were already installed.
"use client";
import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import { prefersReducedMotionNow, useClientReducedMotion } from "../useClientReducedMotion";

// Distance from the viewport top, in px. 0 = the standard nprogress
// placement; see the header comment for why the floating nav is not
// overlapped at this value.
const BAR_TOP_PX = 0;
const BAR_HEIGHT_PX = 2;
const BAR_COLOR = "#D9A441";

// Upstream nprogress bar rules, recolored to the site accent and
// without the spinner (disabled in configure). NProgress sets the
// bar's width/transform inline as it trickles; this only provides
// position, size and colour.
const BAR_CSS = `
#nprogress { pointer-events: none; }
#nprogress .bar {
  background: ${BAR_COLOR};
  position: fixed;
  z-index: 80;
  top: ${BAR_TOP_PX}px;
  left: 0;
  width: 100%;
  height: ${BAR_HEIGHT_PX}px;
}
#nprogress .peg {
  display: block;
  position: absolute;
  right: 0;
  width: 100px;
  height: 100%;
  box-shadow: 0 0 10px ${BAR_COLOR}, 0 0 5px ${BAR_COLOR};
  opacity: 1;
  transform: rotate(3deg) translate(0px, -4px);
}
`;

let configured = false;
function ensureConfigured() {
  if (configured) return;
  // DOM-free: safe to call from event handlers before any mount.
  NProgress.configure({ showSpinner: false, trickleSpeed: 200, minimum: 0.08 });
  configured = true;
}

/** Start the trickle bar. Honest progress only — no percentage is
    ever shown. No-op under prefers-reduced-motion. Safe to call
    before <NProgressBar> has mounted (configure is lazy). */
export function startProgress() {
  if (prefersReducedMotionNow()) return;
  ensureConfigured();
  NProgress.start();
}

/** Complete (and remove) the bar. No-op under prefers-reduced-motion
    and when the bar was never started. */
export function doneProgress() {
  if (prefersReducedMotionNow()) return;
  ensureConfigured();
  NProgress.done();
}

// Reads the current route and finishes the bar whenever it changes.
// Must live inside a Suspense boundary because useSearchParams()
// opts the component out of static rendering.
function NavigationEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams?.toString() ?? "";
  const firstRender = useRef(true);

  // Finish the bar once the new route has committed.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    doneProgress();
  }, [pathname, search]);

  // Start the bar on any click that will trigger a client-side
  // navigation. There is no App Router navigation-start event, so
  // click delegation is the sanctioned replacement. CAPTURE phase:
  // <Link> preventDefault()s in the bubble path before a document
  // bubble listener runs, so delegation must happen at capture
  // (defaultPrevented is still false there for a real navigation).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Hash-only jump or a link to the current URL: no navigation,
      // so no bar (and no flash of a bar that never completes).
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      startProgress();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}

/** Mount once in the locale layout (see the v8 report for the exact
    snippet). Renders the bar's CSS + the Suspense-wrapped route
    listener; the bar element itself is created by nprogress only
    while a navigation / form submit is in flight. Renders nothing
    at all under prefers-reduced-motion. */
export default function NProgressBar() {
  const reduce = useClientReducedMotion();
  if (reduce) return null;
  return (
    <>
      <style>{BAR_CSS}</style>
      <Suspense fallback={null}>
        <NavigationEvents />
      </Suspense>
    </>
  );
}
