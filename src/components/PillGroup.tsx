import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePillMotion } from "../hooks/usePillMotion";

interface PillGroupProps {
  /** Changes whenever the lit item changes (its value is not read): it is what moves the highlight. */
  activeKey: string;
  className?: string;
  /**
   * Opening animation for the header capsules (index.css, `.pg-intro`): when the page opens the capsule, with its items,
   * comes into view in one soft sweep from left to right. The value is how long (ms) to wait before it starts, so the
   * capsules of one bar can follow each other.
   */
  introDelay?: number;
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
export default function PillGroup({ activeKey, className = "", introDelay, children, role, "aria-label": ariaLabel, "aria-labelledby": labelledBy }: PillGroupProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  usePillMotion(listRef, pillRef, activeKey);

  // The opening plays once. When its animation is done the class goes away: otherwise a capsule that was hidden while the
  // page opened (the language selector on a phone, say) would play it, late, the first time it shows up.
  const [intro, setIntro] = useState(introDelay !== undefined);
  useEffect(() => {
    const list = listRef.current;
    if (!intro || !list) return;
    let alive = true;
    const mine = typeof list.getAnimations === "function" ? list.getAnimations().filter((a) => (a as CSSAnimation).animationName?.startsWith("pg-")) : [];
    void Promise.allSettled(mine.map((a) => a.finished)).then(() => {
      if (alive) setIntro(false);
    });
    return () => {
      alive = false;
    };
  }, [intro]);

  return (
    <div
      ref={listRef}
      role={role}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      className={`relative flex items-center gap-1 rounded-full border border-divider bg-surface p-1 ${intro ? "pg-intro" : ""} ${className}`}
      style={intro ? ({ "--pg-start": `${introDelay}ms` } as React.CSSProperties) : undefined}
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
