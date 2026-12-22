/**
 * Concentric circles around the tower: hairlines, evenly spaced, fading out the farther they are. Decorative and
 * behind the tower: the wrapper is a zero-size point at the middle of the stage, so the rings are centered on the
 * tower at every size; they are part of the page background, so they spill out of the stage and the hero and run on behind the next sections. On load they expand
 * outwards from the tower, one after the other. The spacing (`--ring-step`) and the colors are in index.css.
 */
const RINGS = 10;

export default function HeroRings() {
  return (
    <div className="hero-rings" aria-hidden="true">
      {Array.from({ length: RINGS }, (_, i) => {
        const k = i + 1;
        return (
          <span
            key={k}
            className="hero-ring"
            style={{ "--k": k, "--a": `${(13 * (1 - i / (RINGS + 2))).toFixed(1)}%` } as React.CSSProperties}
          />
        );
      })}
    </div>
  );
}
