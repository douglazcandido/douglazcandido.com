import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { prefersReducedMotion } from "../hooks/useReducedMotion";

/**
 * Movement of the highlight. It stretches towards the new item (the edge that leads gets there first, the one that
 * trails catches up), then settles. A move takes longer the farther it goes, within these limits (ms).
 */
const MIN_MS = 320;
const MAX_MS = 520;
const MS_PER_PX = 0.2;
/** Where in the move the pill is at its longest (the leading edge has arrived, the trailing one is on its way). */
const STRETCH_AT = 0.42;
const EASE_OUT = "cubic-bezier(0.3, 0, 0.2, 1)";
const EASE_SETTLE = "cubic-bezier(0.22, 1, 0.36, 1)";

interface PillGroupProps {
  /** Changes whenever the lit item changes (its value is not read): it is what moves the highlight. */
  activeKey: string;
  className?: string;
  children: ReactNode;
  role?: string;
  "aria-label"?: string;
}

/**
 * A capsule (rounded border, surface background) holding a row of items, with one accent pill that moves under the
 * lit one. The items are plain links or buttons inside it; the lit one carries `data-pill-active="true"` and puts
 * its own text color on top of the pill (it should delay that color change, see below). When no item is lit the
 * pill hides.
 *
 * The pill sits at its final place through `transform` and `width` (so it is right without any animation) and the
 * move is a Web Animation on top of that. A new move starts from where the pill is at that instant, so scrolling
 * quickly through several sections never makes it jump back. It is placed again, without animation, when the
 * capsule is resized (a font or a language changes the width of the items).
 *
 * Items should use `transition-colors duration-200` and, when lit, `delay-150`: the new text color then arrives
 * with the pill, and the old one leaves at once.
 */
export default function PillGroup({ activeKey, className = "", children, role, "aria-label": ariaLabel }: PillGroupProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const move = useRef<Animation | null>(null);
  const placed = useRef(false);

  const place = useCallback((animate: boolean) => {
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    const hide = () => {
      move.current?.cancel();
      pill.style.opacity = "0";
    };
    const item = list.querySelector<HTMLElement>('[data-pill-active="true"]');
    const lr = list.getBoundingClientRect();
    if (!item || lr.width === 0) return hide();
    const ir = item.getBoundingClientRect();
    // The lit item is not on screen (a section link below the breakpoint where the links show up).
    if (ir.width === 0) return hide();

    const x = ir.left - lr.left - list.clientLeft;
    const y = ir.top - lr.top - list.clientTop;

    // Where the pill is right now (in the middle of a move, too), before anything is changed.
    const was = pill.getBoundingClientRect();
    const wasShown = placed.current && pill.style.opacity !== "0";
    const fromX = was.left - lr.left - list.clientLeft;
    const fromW = was.width;
    move.current?.cancel();

    pill.style.opacity = "1";
    pill.style.width = `${ir.width}px`;
    pill.style.height = `${ir.height}px`;
    pill.style.transform = `translate(${x}px, ${y}px)`;
    placed.current = true;

    const distance = Math.abs(x - fromX) + Math.abs(ir.width - fromW);
    if (!animate || !wasShown || distance < 1 || prefersReducedMotion()) return;

    const left = Math.min(fromX, x);
    const right = Math.max(fromX + fromW, x + ir.width);
    move.current = pill.animate(
      [
        { transform: `translate(${fromX}px, ${y}px)`, width: `${fromW}px`, easing: EASE_OUT },
        { offset: STRETCH_AT, transform: `translate(${left}px, ${y}px)`, width: `${right - left}px`, easing: EASE_SETTLE },
        { transform: `translate(${x}px, ${y}px)`, width: `${ir.width}px` },
      ],
      { duration: Math.round(Math.min(MAX_MS, MIN_MS + distance * MS_PER_PX)) },
    );
  }, []);

  useLayoutEffect(() => {
    place(true);
  }, [activeKey, place]);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(list);
    return () => {
      observer.disconnect();
      move.current?.cancel();
    };
  }, [place]);

  return (
    <div
      ref={listRef}
      role={role}
      aria-label={ariaLabel}
      className={`relative flex items-center gap-1 rounded-full border border-divider bg-surface p-1 ${className}`}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 rounded-full bg-accent opacity-0 transition-opacity duration-200"
      />
      {children}
    </div>
  );
}
