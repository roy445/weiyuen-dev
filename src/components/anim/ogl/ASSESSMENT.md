# OGL Mouse Flowmap — assessment (redesign v8, Worker D, 2026-12-06)

Reference: OGL (batch 3b) — a minimal WebGL library; the Mouse Flowmap
example renders a fluid-distortion background that follows the cursor.
Assessed for the En.DEV hero. **Recommendation: CONCEPT-ONLY. Do not
implement in this batch.**

## What it would be

A full-screen (or hero-sized) WebGL canvas behind the hero content,
running a flowmap shader: the cursor drags "fluid" through the field,
distorting a soft amber/ink gradient. The honest version needs a
static-frame fallback (a single pre-rendered frame, or the plain paper
background) for no-WebGL / reduced-motion / low-power devices.

## Why not now

1. **It duplicates a job already done.** The site already has a mouse
   spotlight (page-wide amber glow following the cursor,
   `AmbientBackground.tsx`, rAF-throttled ~30fps, mouse-only) plus
   breathing glow blobs and the canvas starfield. The flowmap's job —
   "the page responds to the cursor" — is already served, at near-zero
   cost, by the spotlight. A flowmap would be a fourth ambient layer
   competing on the same surface (restraint gate §10).
2. **Cost is real and permanent.** A new dependency (`ogl`), custom
   GLSL flowmap shader code the site must own and maintain, a
   persistent WebGL context, and a per-frame render loop on every page
   (GPU + battery on mobile). The fallback also has to be built and
   tested anyway — the "cheap" version still costs a fallback.
3. **Maintenance is quiet.** OGL's last notable activity was April
   2025 (per the batch note); it is a small single-maintainer library
   under the Unlicense (permissive, so licensing is not the blocker —
   maintenance is).
4. **Direction of travel is calmer, not busier.** The v6/v7 rounds
   and the theodorusclarence restraint model all point the same way:
   fewer, calmer effects. The hero already has its interactive
   centerpiece (the 3D skill keyboard). A fluid simulation behind it
   would fight the keyboard for attention.
5. **It is not needed for any user-visible job.** No content depends
   on it; no visitor task gets easier. It would be decoration that
   costs a WebGL context.

## When to revisit

If a future redesign ever drops the 3D keyboard and the hero needs a
new interactive centerpiece, revisit the flowmap **as the hero
interaction** (replacing the spotlight, not stacking on top of it).
At that point the spec is:

- Dep: `ogl` — install with `npm install ogl` (do NOT install in
  this batch; no code written, no dep added).
- Component: `src/components/anim/ogl/FlowmapHero.tsx` — owns its
  shader code (no copy-paste from the OGL examples; write the
  flowmap from the technique, per the reference terms), sized to the
  hero only, `pointer: fine` + `prefers-reduced-motion: no-preference`
  gated, with a static-frame fallback (render one frame to canvas on
  mount, or fall back to the plain paper background) when WebGL is
  unavailable.
- Budget: pause the loop when the tab is hidden or the pointer has
  been still for >2s; cap devicePixelRatio at 1.5; remove the mouse
  spotlight while the flowmap is live (one cursor effect, not two).
- Palette: amber `#D9A441` + ink `#F2EFE9` on paper `#0A0A0C` only.

## Verdict

Concept-only. No component written, no dependency installed, no
existing file touched for this item. This file is the deliverable.
