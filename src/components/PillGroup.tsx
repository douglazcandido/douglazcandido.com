import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "../hooks/useReducedMotion";

/** The highlight sliding from one item to the other: same timing and curve as the career tabs (CareerTabs.tsx). */
const PILL_MS = 260;
const PILL_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

interface PillGroupProps {
  /** Changes whenever the lit item changes (its value is not read): it is what moves the highlight. */
  activeKey: string;
  className?: string;
  children: ReactNode;
  role?: string;
  "aria-label"?: string;
}

/**
 * A capsule (rounded border, surface background) holding a row of items, with one accent pill that slides under the
 * lit one, like the career tabs on phones. The items are plain links or buttons inside it; the lit one carries
 * `data-pill-active="true"` (and puts its own text color on top of the pill). When no item is lit the pill hides.
 * The pill is moved with `transform` and `width` only, and placed again (without animation) when the capsule is
 * resized, for example when a font or a language changes the width of the items.
 */
export default function PillGroup({ activeKey, className = "", children, role, "aria-label": ariaLabel }: PillGroupProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const place = useCallback((animate: boolean) => {
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    const item = list.querySelector<HTMLElement>('[data-pill-active="true"]');
    const lr = list.getBoundingClientRect();
    if (!item || lr.width === 0) {
      pill.style.opacity = "0";
      return;
    }
    const ir = item.getBoundingClientRect();
    if (ir.width === 0) {
      // The lit item is not on screen (a section link below the breakpoint where the links show up).
      pill.style.opacity = "0";
      return;
    }
    // Not animated for the first placement (it would slide in from the corner) or when motion is reduced.
    pill.style.transition =
      animate && placed.current && !prefersReducedMotion()
        ? `transform ${PILL_MS}ms ${PILL_EASE}, width ${PILL_MS}ms ${PILL_EASE}, opacity 200ms ease`
        : "none";
    pill.style.opacity = "1";
    pill.style.width = `${ir.width}px`;
    pill.style.height = `${ir.height}px`;
    pill.style.transform = `translate(${ir.left - lr.left - list.clientLeft}px, ${ir.top - lr.top - list.clientTop}px)`;
    placed.current = true;
  }, []);

  useLayoutEffect(() => {
    place(true);
  }, [activeKey, place]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(list);
    return () => observer.disconnect();
  }, [place]);

  return (
    <div
      ref={listRef}
      role={role}
      aria-label={ariaLabel}
      className={`relative flex items-center gap-1 rounded-full border border-divider bg-surface p-1 ${className}`}
    >
      <span ref={pillRef} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 rounded-full bg-accent opacity-0" />
      {children}
    </div>
  );
}
