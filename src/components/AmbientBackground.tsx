"use client";
import { useEffect, useRef } from "react";
import styles from "./AmbientBackground.module.css";

// Ambient background (redesign v5, 2026-12-06) — the page-wide ambient
// system. One fixed layer stack behind all content (z-index -1,
// pointer-events none, aria-hidden) that composes with the v4 Starfield
// into a single calm backdrop, not three competing effects:
//   1. Starfield canvas (v4, separate component): sparse warm-white /
//      orange specks + 6 fireflies, ~30fps canvas.
//   2. Breathing blobs (here, pure CSS): three large soft warm glows
//      that slowly drift and pulse on their own — no JS frames at all,
//      transform/opacity only, so the compositor does the work.
//   3. Mouse spotlight (here): one soft orange radial glow that
//      follows the cursor across the whole page, like the card
//      spotlight (.spot-card) but page-wide.
//
// Palette: BLACK + WHITE + AMBER-GOLD (Wei, 2026-12-06 — "黑白橘好了";
// recolor v6: the accent is a muted antique gold #D9A441, used sparingly
// at low opacity — felt, not noticed). Blobs are amber tints + one faint
// warm-white; the mouse glow is amber. Opacities stay low (<=0.10) so
// content always wins.
//
// Performance / discipline (same standing rules as v2/v4):
//  - GPU-friendly only: CSS transform/opacity for the blobs; the mouse
//    glow moves via CSS custom properties (--ax/--ay), never layout.
//  - Mouse moves are rAF-throttled to ~30fps with a trailing apply, and
//    there is NO continuous loop — work happens only while the pointer
//    actually moves. Nothing runs while the tab is hidden (no events,
//    no rAF). No per-frame React state anywhere.
//  - Mouse spotlight is desktop-pointer only: it never attaches on
//    touch devices (matchMedia "(pointer: fine)" + pointerType check).
//    Touch users simply get the breathing blobs.
//  - Fully off under prefers-reduced-motion: the CSS kill-switch hides
//    the whole layer, and the pointer listener never attaches. Content
//    stays readable with zero motion.
//  - Fixed positioning, inset 0, overflow hidden: the layer can never
//    cause horizontal overflow or block clicks (pointer-events none).
//  - No Lenis, no scroll hijacking, no preventDefault — native
//    scrolling only. The layer never receives pointer events.

const FRAME_MS = 1000 / 30; // ~30fps cap, same budget as the starfield

export default function AmbientBackground() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;
    // Desktop mouse only, motion-ok users only. Touch devices and
    // reduced-motion users keep the breathing blobs (CSS) and never get
    // a cursor glow they cannot use.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let last = 0;
    let px = 0;
    let py = 0;

    // Trailing throttle: apply the latest pointer position at most once
    // per FRAME_MS; if a frame arrives too soon, re-schedule so the
    // final position is never dropped when the pointer stops moving.
    const apply = (now: number) => {
      raf = 0;
      if (now - last < FRAME_MS) {
        raf = requestAnimationFrame(apply);
        return;
      }
      last = now;
      glow.style.setProperty("--ax", `${px}px`);
      glow.style.setProperty("--ay", `${py}px`);
      glow.style.opacity = "1";
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      glow.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div aria-hidden="true" className={styles.ambient}>
      <div className={`${styles.blob} ${styles.blobA}`} />
      <div className={`${styles.blob} ${styles.blobB}`} />
      <div className={`${styles.blob} ${styles.blobC}`} />
      <div ref={glowRef} className={styles.mouseGlow} />
    </div>
  );
}
