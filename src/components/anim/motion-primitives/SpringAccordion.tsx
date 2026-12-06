// SpringAccordion — motion-primitives "Accordion" (MIT,
// ibelick/motion-primitives), recolored to the En.DEV tokens
// (2026-12-06, v8 animation batch).
//
// Panels open/close with a spring height transition (framer-motion
// animates height to "auto" + fades the content), instead of an
// instant show/hide. Intended mount: the HowIWork steps (the 4 real
// steps from the approved order terms) and/or a Services detail
// accordion — titles and content always come from the caller's real
// data, never invented.
//
// Accessibility: each header is a <button> with aria-expanded and
// aria-controls; each panel is a region labelled by its header.
// Content is visible by default in the sense that matters: the first
// panel can be opened on load via defaultOpenId, and every title is
// always in the DOM. Closed panels render no content until opened
// (standard accordion behaviour).
//
// Reduced motion: no AnimatePresence, no height animation — the open
// panel's content renders plainly and instantly.
"use client";
import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useClientReducedMotion } from "../useClientReducedMotion";

export type AccordionItem = {
  /** Stable id — used for aria-controls / panel ids and open state. */
  id: string;
  /** Always-visible header (real step title / service name). */
  title: string;
  /** Panel content, rendered only while the item is open. */
  content: ReactNode;
};

const HEIGHT_SPRING = { type: "spring", stiffness: 300, damping: 32 } as const;

export function SpringAccordion({
  items,
  defaultOpenId = null,
  allowMultiple = false,
  onToggle,
  className,
}: {
  items: AccordionItem[];
  /** Id of the panel open on first render (null = all closed). */
  defaultOpenId?: string | null;
  /** false (default): opening one panel closes the others.
      true: panels toggle independently. */
  allowMultiple?: boolean;
  /** Fired after a toggle with the id and its new open state. */
  onToggle?: (id: string, open: boolean) => void;
  className?: string;
}) {
  const reduce = useClientReducedMotion();
  const baseId = useId();
  const [openIds, setOpenIds] = useState<string[]>(() =>
    defaultOpenId && items.some((it) => it.id === defaultOpenId) ? [defaultOpenId] : []
  );

  if (items.length === 0) return null;

  // Computed from the current state outside the setter (no side
  // effects inside a state updater — StrictMode double-invokes
  // updaters in dev, which would fire onToggle twice).
  const toggle = (id: string) => {
    const isOpen = openIds.includes(id);
    const next = isOpen
      ? openIds.filter((x) => x !== id)
      : allowMultiple
        ? [...openIds, id]
        : [id];
    onToggle?.(id, !isOpen);
    setOpenIds(next);
  };

  return (
    <div className={className}>
      {items.map((item) => {
        const open = openIds.includes(item.id);
        const buttonId = `${baseId}-${item.id}-button`;
        const panelId = `${baseId}-${item.id}-panel`;
        const panel = (
          <div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            className="overflow-hidden"
          >
            <div className="pb-5 pt-1 text-sm leading-relaxed text-muted">{item.content}</div>
          </div>
        );
        return (
          <div key={item.id} className="border-b border-line first:border-t">
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left font-display text-base font-bold text-ink transition-colors hover:text-accent"
              >
                <span>{item.title}</span>
                {/* Chevron: rotates 180deg when open. Pure transform;
                    the global reduced-motion kill-switch in globals.css
                    collapses the transition to ~0ms, so it flips
                    instantly for reduced-motion users. The icon is
                    decorative (aria-hidden); state is conveyed by
                    aria-expanded. */}
                <ChevronDown
                  aria-hidden
                  size={18}
                  className={`shrink-0 text-accent transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                />
              </button>
            </h3>
            {reduce ? (
              open ? panel : null
            ) : (
              <AnimatePresence initial={false}>
                {open ? (
                  <motion.div
                    key={item.id}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={HEIGHT_SPRING}
                    className="overflow-hidden"
                  >
                    {/* The inner region carries the aria wiring; the
                        motion wrapper only animates height. */}
                    <div id={panelId} role="region" aria-labelledby={buttonId}>
                      <div className="pb-5 pt-1 text-sm leading-relaxed text-muted">{item.content}</div>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            )}
          </div>
        );
      })}
    </div>
  );
}
