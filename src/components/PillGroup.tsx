import { useRef, type ReactNode } from "react";
import { usePillMotion } from "../hooks/usePillMotion";

interface PillGroupProps {
  /** Changes whenever the lit item changes (its value is not read): it is what moves the highlight. */
  activeKey: string;
  className?: string;
  children: ReactNode;
  role?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

/**
 * A capsule (rounded border, surface background) holding a row of items, with one accent pill that moves under the
 * lit one (see usePillMotion). The items are plain links or buttons inside it; the lit one carries
 * `data-pill-active="true"`, and styles its on-accent text with `data-[under=true]:` (see usePillMotion). Used by the menu and the language
 * selectors; the career tabs have the same look with their own markup.
 */
export default function PillGroup({ activeKey, className = "", children, role, "aria-label": ariaLabel, "aria-labelledby": labelledBy }: PillGroupProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  usePillMotion(listRef, pillRef, activeKey);

  return (
    <div
      ref={listRef}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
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
