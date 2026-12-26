import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import Reveal from "./Reveal";
import { useInView } from "../hooks/useInView";
import { FIRST_YEAR, LAST_YEAR, timeline, years, type TimelineEntry, type Track } from "../data/timeline";
import { profile } from "../data/profile";
import { useI18n } from "../i18n/context";
import type { Dict } from "../i18n/pt";

/** How many older cards of a stack peek out behind the one in front. */
const MAX_DEPTH = 2;

const IN_VIEW = { threshold: 0.05 };

type Place = { state: "front" | "back" | "gone"; depth: number };

/**
 * Where a card is in its stack at a given year: in front when it is the newest one that has already started, behind
 * (one step per newer card that has started too) when it is older, out of the stack when it starts later.
 */
function placeOf(entries: readonly TimelineEntry[], i: number, year: number): Place {
  if (entries[i].startYear > year) return { state: "gone", depth: 0 };
  const depth = entries.filter((e, j) => j > i && e.startYear <= year).length;
  if (depth === 0) return { state: "front", depth };
  return depth > MAX_DEPTH ? { state: "gone", depth: 0 } : { state: "back", depth };
}

/** The texts of one card, whichever track it is on. */
function textOf(entry: TimelineEntry, c: Dict["career"]) {
  if (entry.track === "professional") {
    const role = c.items[entry.index];
    return { title: role.title, period: role.period, sub: profile.company, note: "", items: role.items };
  }
  const course = c.academic[entry.index];
  return { title: course.title, period: course.period, sub: course.school, note: course.note, items: course.items };
}

const byTrack = (track: Track) => timeline.filter((e) => e.track === track);

/** Has the track got a card at that year (is it in the stack at all)? */
const hasCard = (track: Track, year: number) => byTrack(track).some((e) => e.startYear <= year);

/** Older cards that can peek out above the front one, the same for both stacks: it sets the room reserved for them. */
const PEEKING = Math.min(Math.max(byTrack("professional").length, byTrack("academic").length) - 1, MAX_DEPTH);

/**
 * Career on tablets and desktops: two stacks of cards, professional on the left and academic on the right, and between
 * them a scrubber over the years (the central axis). The chosen year decides which card of each stack is in front;
 * the older ones peek out above it, behind. Click a year, drag along the axis, use the arrow keys, or click the tab of
 * an older card to travel there. It opens on the present.
 *
 * A stack is as tall as its tallest card (all cards share one grid cell), so choosing another year never moves the
 * rest of the page.
 */
export default function CareerDeck() {
  const { t } = useI18n();
  const [year, setYear] = useState(LAST_YEAR);
  const { ref, isInView } = useInView<HTMLDivElement>(IN_VIEW);

  // For screen readers: what is in front after a change of year.
  const inFront = (["professional", "academic"] as const)
    .map((track) => {
      const entries = byTrack(track);
      const i = entries.findLastIndex((e) => e.startYear <= year);
      return i < 0 ? null : textOf(entries[i], t.career).title;
    })
    .filter(Boolean)
    .join(", ");

  return (
    <div ref={ref} className={`dk ${isInView ? "pipe-visible" : ""}`} style={{ "--n": PEEKING } as CSSProperties}>
      <span aria-hidden="true" className="dk-cap col-start-1 text-right">
        {t.career.professionalLabel}
      </span>
      <span aria-hidden="true" className="dk-cap col-start-3">
        {t.career.academicLabel}
      </span>

      <Reveal eager className="dk-col-pro">
        <Deck track="professional" year={year} onPick={setYear} />
      </Reveal>

      <Axis year={year} onPick={setYear} left={hasCard("professional", year)} right={hasCard("academic", year)} />

      <Reveal eager delay={120} className="dk-col-ac">
        <Deck track="academic" year={year} onPick={setYear} />
      </Reveal>

      <p className="sr-only" aria-live="polite">
        {year}: {inFront}
      </p>
    </div>
  );
}

/** One stack: all the cards of a track, each placed for the chosen year. */
function Deck({ track, year, onPick }: { track: Track; year: number; onPick: (year: number) => void }) {
  const { t } = useI18n();
  const entries = byTrack(track);
  const compact = track === "academic";

  return (
    <ul className="dk-stack">
      {entries.map((entry, i) => {
        const { state, depth } = placeOf(entries, i, year);
        const text = textOf(entry, t.career);
        const current = !!entry.current && state === "front";
        const hidden = state !== "front";

        return (
          <li key={entry.index} className="dk-card" data-state={state} style={{ "--d": depth, "--z": i + 1 } as CSSProperties}>
            {/* The tab of an older card: shows its title and period, and brings it to the front. */}
            <button
              type="button"
              className="dk-peek"
              inert={state !== "back"}
              tabIndex={state === "back" ? 0 : -1}
              aria-label={`${t.career.jumpTo}: ${text.title} (${text.period})`}
              onClick={() => onPick(entry.startYear)}
            >
              <span className="dk-peek-title">{text.title}</span>
              <span className="dk-peek-period">{text.period}</span>
            </button>

            <div
              inert={hidden}
              aria-hidden={hidden || undefined}
              className={`dk-body flex flex-1 flex-col ${compact ? "p-[clamp(14px,1.4vw,20px)]" : "p-[clamp(16px,1.7vw,24px)]"}`}
            >
              <p className={`m-0 flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase ${current ? "text-accent" : "text-neutral-500"}`}>
                {current && (
                  <span aria-hidden="true" className="relative inline-block h-[7px] w-[7px] shrink-0 rounded-full bg-accent">
                    <span className="pipe-pulse absolute inset-0 rounded-full border border-accent" />
                  </span>
                )}
                {text.period}
              </p>
              <h3
                className={
                  compact
                    ? "m-0 mt-2 font-display text-[clamp(16px,1.3vw,20px)] leading-[1.2] font-semibold tracking-[-0.02em] text-pretty"
                    : "m-0 mt-2 font-display text-[clamp(18px,1.6vw,24px)] leading-[1.15] font-semibold tracking-[-0.02em] text-pretty"
                }
              >
                {text.title}
              </h3>
              <p className={`m-0 mt-1 leading-[1.4] text-neutral-500 ${compact ? "text-[13px]" : "text-[14px]"}`}>{text.sub}</p>
              {text.note && <p className="m-0 mt-1 text-[11.5px] leading-[1.4] text-neutral-500">{text.note}</p>}
              {text.items.length > 0 && <TopicList items={text.items} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The year scrubber: one pill per year down the axis and a handle that slides to the chosen one (its pill rolls the
 * years past like an odometer). A radio group for keyboards and screen readers; pressing or dragging on the axis
 * picks the year under the pointer.
 */
function Axis({ year, onPick, left, right }: { year: number; onPick: (year: number) => void; left: boolean; right: boolean }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const index = year - FIRST_YEAR;

  const yearAt = (clientY: number) => {
    const box = ref.current!.getBoundingClientRect();
    const i = Math.floor(((clientY - box.top) / box.height) * years.length);
    return FIRST_YEAR + Math.min(years.length - 1, Math.max(0, i));
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onPick(yearAt(e.clientY));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current) onPick(yearAt(e.clientY));
  };
  const stopDragging = () => {
    dragging.current = false;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = index;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = Math.max(0, index - 1);
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") next = Math.min(years.length - 1, index + 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = years.length - 1;
    else return;
    e.preventDefault();
    onPick(FIRST_YEAR + next);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={t.career.timelineLabel}
      className="dk-axis"
      style={{ "--rows": years.length } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onKeyDown={onKeyDown}
    >
      {years.map((y) => (
        <button
          key={y}
          type="button"
          role="radio"
          aria-checked={y === year}
          tabIndex={y === year ? 0 : -1}
          className="dk-year"
          onClick={() => onPick(y)}
        >
          {y}
        </button>
      ))}

      {/* The branches of the handle (data-left / data-right) only reach for a stack that has a card at this year. */}
      <span aria-hidden="true" className="dk-handle" data-left={left} data-right={right} style={{ "--i": index } as CSSProperties}>
        <span className="dk-pill">
          <span className="dk-roll">
            {years.map((y) => (
              <span key={y}>{y}</span>
            ))}
          </span>
        </span>
      </span>
    </div>
  );
}

/** Bulleted topics of a card. */
function TopicList({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 mt-3.5 flex list-none flex-col gap-2 p-0">
      {items.map((item) => (
        <li key={item} className="relative pl-4 text-[14px] leading-[1.5] text-neutral-400">
          <span aria-hidden="true" className="absolute top-[0.62em] left-0 h-1 w-1 rounded-full bg-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}
