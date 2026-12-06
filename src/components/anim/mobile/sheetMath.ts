// Pure sheet math for MobileSheet (redesign v9, Part 1).
//
// Kept in its own module with no imports — so the unit tests can import
// it without pulling in the component's CSS module (tsx cannot parse
// .module.css). MobileSheet.tsx imports from here.

/** Dismiss rule (Vaul's velocity close, as a pure function): the sheet
 * closes when it was dragged down far enough (> 90px), or flicked down
 * fast enough (> 500px/s) — a slow short drag snaps back. */
export function shouldDismissSheet(offsetY: number, velocityY: number): boolean {
  return offsetY > 90 || velocityY > 500;
}

/** Vaul's iOS-sheet curve, as a value — the easing, not the dependency. */
export const SHEET_EASE = [0.32, 0.72, 0, 1] as const;

/** Sheet geometry: max height as a fraction of the dynamic viewport,
 * and the drag handle size (px). */
export const SHEET_MAX_DVH = 85;
export const SHEET_HANDLE_WIDTH = 48;
