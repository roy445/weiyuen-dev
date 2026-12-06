# Restraint gate — En.DEV animation checklist (redesign v8, Worker D, 2026-12-06)

Reference: theodorusclarence.com (batch 3a §6) — the restraint model.
En.DEV already has many animations (3D keyboard, decode entrance,
counters, marquee, spotlight, starfield, blobs, shimmer, magic card,
tilt, scroll progress). Rule, in the author's words as adopted here:
**one more animation must earn its place.**

The coordinator applies this checklist to EVERY animation at
integration, including the ones in this batch. Any item that fails is
cut or sent back — no exceptions, no "but it's subtle".

## The gate (all must pass)

1. **It earns its place.** It does a named user-visible job (e.g.
   "tells the visitor the page changed", "reveals the real cover").
   "It looks nice" alone is not a job. If the job is already done by
   another animation on the same surface, one of them goes.
2. **Content is visible without JS.** No pre-hide: the animation only
   ADDS a class (`.in`, `.enter`) that plays an entrance. If
   IntersectionObserver never fires, or JS fails, the content is
   still there, fully legible.
3. **Off under prefers-reduced-motion — two layers.** A JS gate (the
   shared `useClientReducedMotion` hook) AND a CSS kill-switch
   (`@media (prefers-reduced-motion: reduce)`) in the same file.
   Either layer alone must be enough to kill it.
4. **No scroll hijacking.** No Lenis, no ScrollSmoother, no
   `preventDefault` on wheel/scroll, no wheel listeners. Scroll is
   read-only (`useScroll`, IntersectionObserver) — never driven.
5. **No new dependency without justification.** The dep, the exact
   install command, and why the existing stack (framer-motion, CSS,
   lucide) cannot do it — written down, not assumed. No install is
   run by a worker; the coordinator/owner installs.
6. **Tokens only.** Paper `#0A0A0C`, ink `#F2EFE9`, accent `#D9A441`.
   No new accent colours, no gradients that smuggle in a second
   accent. Muted text stays `rgb(var(--muted))`.
7. **No fake content.** No invented stats, levels, percentages,
   proficiency bars, or placeholder art. Every animated element
   shows real data or is honestly decorative (aria-hidden).
8. **Performance budget.** Transform / opacity / clip-path only —
   never layout properties. No continuous loop unless rAF-throttled
   to ≤30fps with idle-off (nothing runs while the tab is hidden or
   the pointer is still). Entrance ≤600ms.
9. **Works without a mouse.** Touch and keyboard users get the full
   content; hover-only meaning is forbidden. Focus states stay
   intact; nothing traps focus.
10. **One effect per surface.** If two animations compete on the same
    element (e.g. a hover zoom AND a reveal zoom on one cover), cut
    one. The hero keyboard is the one interactive centerpiece; the
    ambient layers are one composed backdrop, not three effects.
11. **No infinite motion on text.** Looping animation is for ambient
    layers and decorative marks only — never on headings, body copy,
    or controls (the grandfathered marquee and badge ring are the
    only exceptions, and they stay as-is).
12. **Accessibility.** Decorative animation is `aria-hidden`; no
    meaning is carried by motion alone; animated state changes are
    not announced unless the user asked for them.

## Applied to this batch's own additions (Worker D)

| Addition | Gate verdict |
| --- | --- |
| PageTransition state machine + spring enter | Pass. Named job (route change feedback); CSS keyframes so no-JS still animates; reduced-motion two layers; 120ms exit / 600ms enter; transform+opacity only. |
| GalleryReveal cover/thumb | Pass. Named job (cover + gallery entrances); visible-by-default pattern; two-layer reduced-motion; no new dep. |
| CategoryMark | Pass. Named job (identify the skill category); decorative, aria-hidden; no level info; zero new deps. |
| OGL flowmap hero | **Cut — concept-only** (see `ogl/ASSESSMENT.md`). Fourth ambient layer duplicating the mouse spotlight; new dep + owned shader + WebGL context for a job already done. |
| Folio-2025 three.js / physics | **Refused outright** — concept note only, no code. |
| Lottie per-category (option b) | **Refused** — no real art exists; would be decorative filler + a new dep. CategoryMark instead. |
| Proficiency bars / percentages | **Refused** — forbidden (invented levels). |
| Framer-motion spring for the page enter | **Cut** — JS-driven `initial={{ opacity: 0 }}` risks hiding content pre-hydration; replaced with the same spring sampled into CSS keyframes. |
| AnimatePresence exit | **Cut** — App Router layouts don't unmount, so exits never fire; the machine + stale-children swap is the replacement. |
| Cover zoom inside GalleryReveal | **Cut** — would fight the detail page's existing motion-safe hover zoom on the same image. Clip wipe only. |
| Ken Burns / auto-zooming covers | **Cut** — continuous motion on content images; restraint. |
| A second progress indicator for route changes | **Not mine** — nprogress belongs to another worker; PageTransition stays silent so the two never double up. |
