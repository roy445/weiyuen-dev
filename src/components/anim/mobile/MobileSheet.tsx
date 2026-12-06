// MobileSheet (redesign v9, Part 1 — mobile animations).
//
// Reference: emilkowalski/vaul (8,838★, MIT) — the iOS-style bottom
// sheet (snap points, drag-to-dismiss, velocity close, the
// cubic-bezier(0.32, 0.72, 0, 1) / 500ms sheet curve). DECISION: the
// dependency was REFUSED (see redesign-v9-part1-mobile.md §3). Vaul is
// ~21 kB + a Radix Dialog base for behaviour framer-motion — already
// installed — covers with drag + AnimatePresence: one snap point (the
// sheet is short by design), drag-from-handle to dismiss, velocity
// close, backdrop fade. Owning the ~150 lines keeps the sheet in the
// site's tokens and avoids a slow-maintenance single-maintainer dep.
//
// How it works:
//  - Fixed bottom sheet, max 85dvh, content scrolls natively inside.
//    The sheet is PORTALED to document.body: a fixed-position element
//    inside a transformed/filtered ancestor (e.g. the mobile Reveal
//    branch, whose finished entrance keeps a filled transform + blur)
//    would be positioned relative to that ancestor instead of the
//    viewport — the portal removes every such ancestor, so the sheet
//    is always viewport-relative. This is the same reason Radix/Vaul
//    portal their dialogs.
//  - ONLY the drag handle (and the header row) starts a drag — the
//    body scrolls normally, so the sheet never fights native scrolling.
//    Drag down past 90px, or flick down faster than 500px/s, dismisses.
//  - Backdrop tap, Escape, and the close button all dismiss.
//  - Body scroll is locked while open (a modal lock, not scroll
//    hijacking: the page underneath is inert while the sheet is up).
//  - Under prefers-reduced-motion there is no slide at all — the sheet
//    appears/disappears instantly (opacity-only exit, duration 0).
//  - iOS safe area: bottom padding is max(16px, safe-area-inset-bottom).
//
// The dismiss rule lives in ./sheetMath (pure, no imports) so tests can
// import it without the CSS module.
"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { useClientReducedMotion } from "../useClientReducedMotion";
import { useHaptics } from "./useHaptics";
import { SHEET_EASE, shouldDismissSheet } from "./sheetMath";
import styles from "./MobileSheet.module.css";

export function MobileSheet({
  open,
  onClose,
  title,
  closeLabel = "Close",
  children,
}: {
  /** Controlled open state; AnimatePresence handles the exit. */
  open: boolean;
  onClose: () => void;
  /** Sheet heading — also the dialog's accessible name. */
  title: string;
  /** Accessible label for the close button. */
  closeLabel?: string;
  children: ReactNode;
}) {
  const reduce = useClientReducedMotion();
  const { trigger } = useHaptics();
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();

  // Body scroll lock while the sheet is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open ]);

  // Escape closes; focus moves into the sheet when it opens.
  // preventScroll: the sheet is portaled to the end of <body>, so a
  // plain focus() would scroll the page to its in-flow position.
  useEffect(() => {
    if (!open) return;
    sheetRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const close = () => {
    trigger("light");
    onClose();
  };

  // Portaled to <body> (see the header comment): without this, a
  // fixed-position sheet inside a transformed ancestor (e.g. the
  // mobile Reveal branch) is positioned relative to that ancestor.
  // `open` can only become true after a user gesture post-mount, so
  // `document` exists whenever this renders anything; the guard keeps
  // the server render (open is false there) safe either way.
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            key="backdrop"
            aria-hidden="true"
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
            onClick={close}
          />
          <motion.div
            key="sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className={styles.sheet}
            initial={reduce ? { y: 0, opacity: 1 } : { y: "100%" }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? { y: 0, opacity: 0 } : { y: "100%", opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.5, ease: SHEET_EASE }}
            drag={reduce ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (shouldDismissSheet(info.offset.y, info.velocity.y)) close();
            }}
          >
            {/* Drag handle — the ONLY drag start zone, so the sheet body
                scrolls natively. touch-action none here keeps the browser
                from stealing the vertical pan for scrolling. */}
            <div
              aria-hidden="true"
              className={styles.handle}
              onPointerDown={(e) => dragControls.start(e)}
            />
            <div className={styles.head}>
              <p className={styles.title}>{title}</p>
              <button type="button" onClick={close} aria-label={closeLabel} className={styles.closeBtn}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.body}>{children}</div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
