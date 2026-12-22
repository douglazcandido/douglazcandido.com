import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "./useReducedMotion";

/**
 * The pill follows its target through two springs in a row: an "aim" point first eases towards the lit item (a
 * critically damped follower), and the pill is pulled towards the aim by a spring of its own. Chained like this the
 * motion starts gently (the speed builds up instead of being there from the first frame, which is what makes a
 * plain spring feel abrupt), flows through the middle and arrives softly. Because it is physics and not a fixed
 * curve, a new target in the middle of a move simply bends the course and keeps the speed it already has: quick
 * changes (a click while it is still travelling, the page scrolling past several sections) stay one continuous
 * motion instead of restarting from rest.
 *
 * Rates are in rad/s: the aim at AIM_RATE, the pill at PILL_RATE with a damping ratio of PILL_DAMPING. Roughly:
 * 95% of the way after 0.43 s, settled after 0.8 s, whatever the distance.
 */
const AIM_RATE = 12;
const PILL_RATE = 16;
const PILL_DAMPING = 0.6;
/** Fixed physics step (s): the simulation is stable and gives the same motion at 60 and at 144 Hz. */
const STEP = 1 / 240;
/** The lit item's text takes its on-accent color once the pill covers this share of it. */
const UNDER_SHARE = 0.5;

interface PillState {
  /** Where the pill is and how fast it is going (px, px/s): left edge and width. */
  x: number;
  w: number;
  vx: number;
  vw: number;
  /** The aim point the pill is pulled towards (it eases towards the target), and its speed. */
  ax: number;
  aw: number;
  vax: number;
  vaw: number;
  /** Where it is heading: the lit item's left edge, width and top. */
  tx: number;
  tw: number;
  ty: number;
  shown: boolean;
  raf: number;
  last: number;
  item: HTMLElement | null;
}

/**
 * Keeps `pill` (an absolutely positioned element at the top left of `list`) under the item of `list` that carries
 * `data-pill-active="true"`. `activeKey` changes whenever the lit item changes (its value is not read): it is
 * what sends the pill to the new item. When no item is lit, or the lit one is not on screen, the pill hides.
 *
 * The item the pill is under gets `data-under="true"` once the pill covers most of it: that, not the lit state
 * itself, is what the items style their on-accent text color with (`data-[under=true]:text-on-accent`), so the text
 * turns light exactly as the pill arrives under it, however long the run was. The pill should have
 * `transition-opacity` for its fade in and out. When `list` is resized (a font or a language changes the width of
 * the items) or motion is reduced, the pill is simply put in place.
 */
export function usePillMotion(listRef: RefObject<HTMLElement | null>, pillRef: RefObject<HTMLElement | null>, activeKey: string): void {
  const state = useRef<PillState>({ x: 0, w: 0, vx: 0, vw: 0, ax: 0, aw: 0, vax: 0, vaw: 0, tx: 0, tw: 0, ty: 0, shown: false, raf: 0, last: 0, item: null });

  const paint = useCallback(() => {
    const s = state.current;
    const pill = pillRef.current;
    if (!pill) return;
    pill.style.transform = `translate3d(${s.x}px, ${s.ty}px, 0)`;
    pill.style.width = `${s.w}px`;
    if (s.item) {
      const overlap = Math.max(0, Math.min(s.x + s.w, s.tx + s.tw) - Math.max(s.x, s.tx)) / s.tw;
      if (overlap >= UNDER_SHARE) s.item.dataset.under = "true";
      else delete s.item.dataset.under;
    }
  }, [pillRef]);

  const stop = useCallback(() => {
    cancelAnimationFrame(state.current.raf);
    state.current.raf = 0;
  }, []);

  /** Puts the pill on its target at once. */
  const snap = useCallback(() => {
    const s = state.current;
    stop();
    s.x = s.ax = s.tx;
    s.w = s.aw = s.tw;
    s.vx = s.vw = s.vax = s.vaw = 0;
    paint();
  }, [paint, stop]);

  const tick = useCallback(
    function frame(now: number) {
      const s = state.current;
      const dt = Math.min((now - s.last) / 1000, 0.05);
      s.last = now;
      const steps = Math.max(1, Math.round(dt / STEP));
      const h = dt / steps;
      const aimK = AIM_RATE * AIM_RATE;
      const aimC = 2 * AIM_RATE;
      const pillK = PILL_RATE * PILL_RATE;
      const pillC = 2 * PILL_DAMPING * PILL_RATE;
      for (let i = 0; i < steps; i++) {
        s.vax += (-aimK * (s.ax - s.tx) - aimC * s.vax) * h;
        s.ax += s.vax * h;
        s.vaw += (-aimK * (s.aw - s.tw) - aimC * s.vaw) * h;
        s.aw += s.vaw * h;
        s.vx += (-pillK * (s.x - s.ax) - pillC * s.vx) * h;
        s.x += s.vx * h;
        s.vw += (-pillK * (s.w - s.aw) - pillC * s.vw) * h;
        s.w += s.vw * h;
      }
      const settled =
        Math.abs(s.x - s.tx) < 0.05 && Math.abs(s.w - s.tw) < 0.05 && Math.abs(s.vx) < 0.5 && Math.abs(s.vw) < 0.5 &&
        Math.abs(s.ax - s.tx) < 0.05 && Math.abs(s.aw - s.tw) < 0.05 && Math.abs(s.vax) < 0.5 && Math.abs(s.vaw) < 0.5;
      if (settled) {
        snap();
        return;
      }
      paint();
      s.raf = requestAnimationFrame(frame);
    },
    [paint, snap],
  );

  const place = useCallback(
    (animate: boolean) => {
      const list = listRef.current;
      const pill = pillRef.current;
      if (!list || !pill) return;
      const s = state.current;
      const clearUnder = (except: HTMLElement | null) => {
        list.querySelectorAll<HTMLElement>("[data-under]").forEach((el) => {
          if (el !== except) delete el.dataset.under;
        });
      };
      const hide = () => {
        stop();
        clearUnder(null);
        s.item = null;
        s.shown = false;
        pill.style.opacity = "0";
      };

      const item = list.querySelector<HTMLElement>('[data-pill-active="true"]');
      const lr = list.getBoundingClientRect();
      if (!item || lr.width === 0) return hide();
      const ir = item.getBoundingClientRect();
      // The lit item is not on screen (a section link below the breakpoint where the links show up).
      if (ir.width === 0) return hide();

      clearUnder(item);
      s.item = item;
      s.tx = ir.left - lr.left - list.clientLeft;
      s.ty = ir.top - lr.top - list.clientTop;
      s.tw = ir.width;
      pill.style.height = `${ir.height}px`;
      pill.style.opacity = "1";

      if (!animate || !s.shown || prefersReducedMotion()) {
        s.shown = true;
        snap();
        return;
      }
      s.shown = true;
      if (!s.raf) {
        s.last = performance.now();
        s.raf = requestAnimationFrame(tick);
      }
    },
    [listRef, pillRef, snap, stop, tick],
  );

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
      stop();
    };
  }, [listRef, place, stop]);
}
