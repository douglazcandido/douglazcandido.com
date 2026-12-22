import { useInView } from "../hooks/useInView";

/**
 * Concentric hairline circles as a piece of the page background, like the ones around the hero's tower, but sized by
 * the section they sit in: the box is taller than the section (125% of its height, within a minimum and a maximum),
 * so the circles spill over the sections next to it at every screen size. Centered on the left edge of the page,
 * so the side cuts them in half. Behind all the content (`-z-10`, inside the page root's own stacking context) and
 * never in the way (`pointer-events-none`). Put it inside a `relative` section that does not clip. The rings expand
 * outwards the first time any part of the box is on screen (`.section-rings` in index.css).
 */
const RINGS = 7;

// A constant, so the observer is not set up again on every render.
const IN_VIEW = { threshold: 0, rootMargin: "0px" };

export default function SectionRings() {
  const { ref, isInView } = useInView<HTMLDivElement>(IN_VIEW);
  return (
    <div ref={ref} aria-hidden="true" className={`section-rings ${isInView ? "rings-in" : ""}`}>
      {Array.from({ length: RINGS }, (_, i) => (
        <span
          key={i}
          className="section-ring"
          style={{ "--k": i + 1, "--n": RINGS, "--a": `${(14 * (1 - i / (RINGS + 2))).toFixed(1)}%` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
