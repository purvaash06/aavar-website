/**
 * The AAVAR mark, wordmark, and lockup.
 *
 * Built as geometry rather than a traced sketch, because every element in the
 * brand board carries a stated meaning and each one has to stay individually
 * legible at a 16px favicon and on a woven neck label:
 *
 *   The A       ascension — the journey upward
 *   The circle  Maya — the veil you must see through
 *   The star    consciousness — the light within
 *   The dot     the self — the spark, the starting point
 *   The line    the path — self aligned to the divine
 *
 * Everything is stroked on a single shared grid, so scaling the viewBox scales
 * the whole construction without the relationships drifting. Strokes are
 * `vectorEffect="non-scaling-stroke"`-free on purpose: the weights are meant to
 * grow with the mark, the way an engraved tag does.
 *
 * `currentColor` throughout — the mark inherits from its context so the same
 * component works on void, on bone, and inside a gold "light" moment without
 * a second copy.
 */

type MarkProps = {
  /** Rendered pixel height. Width follows the aspect ratio. */
  size?: number;
  className?: string;
  /** Draws the star in the accent colour rather than currentColor. */
  luminous?: boolean;
  title?: string;
};

/* The four-pointed star of consciousness. Concave sides so it reads as light
 * rather than as a compass rose. Centred on (50, 60) with a 15u reach. */
const STAR_PATH =
  "M50 45 C50.8 54.5 55.5 59.2 65 60 C55.5 60.8 50.8 65.5 50 75 " +
  "C49.2 65.5 44.5 60.8 35 60 C44.5 59.2 49.2 54.5 50 45 Z";

export function AavarMark({ size = 64, className, luminous, title }: MarkProps) {
  return (
    <svg
      viewBox="0 0 100 112"
      height={size}
      width={(size * 100) / 112}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}

      {/* The path — drawn first so the A and the circle sit over it. */}
      <path d="M50 12V96" strokeWidth={1.6} opacity={0.55} />

      {/* Maya — the veil. */}
      <circle cx={50} cy={60} r={21} strokeWidth={2.8} />

      {/* Ascension. Open at the base: the journey is not a closed shape. */}
      <path d="M7 105L50 6L93 105" strokeWidth={4.6} />

      {/* Consciousness. */}
      <path
        d={STAR_PATH}
        fill={luminous ? "var(--noor)" : "currentColor"}
        stroke="none"
      />

      {/* The self. */}
      <circle cx={50} cy={96} r={3.6} fill="currentColor" stroke="none" />
    </svg>
  );
}

/**
 * ΛΛVΛR — runic geometry, no curves and no crossbars.
 *
 * The unbarred A is the whole point: it is the mark repeated four-fifths of the
 * way across the word, so the logotype reads as the symbol even when the symbol
 * is not present. Tracking is deliberately enormous; at anything tighter the
 * triangles start to look like a font instead of a construction.
 */
export function AavarWordmark({
  size = 28,
  className,
  strokeWidth = 3.1,
  title,
}: MarkProps & { strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 194 34"
      height={size}
      width={(size * 194) / 34}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="butt"
      strokeLinejoin="miter"
      role={title ? "img" : "presentation"}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      <path d="M0 34L13 0L26 34" />
      <path d="M42 34L55 0L68 34" />
      <path d="M84 0L97 34L110 0" />
      <path d="M126 34L139 0L152 34" />
      {/* R — angular bowl, kicked leg. */}
      <path d="M168 34V0H186L194 8L186 16H168" />
      <path d="M182 16L194 34" />
    </svg>
  );
}

/**
 * Mark over wordmark over tagline — the primary lockup.
 *
 * Note the tagline: the brand board says "BECOMING SOMETHING." while the launch
 * plan says "The Art of Becoming." Both are wired through `tagline` so whichever
 * survives the decision only has to change in one place.
 */
export function AavarLockup({
  size = 96,
  tagline = "BECOMING SOMETHING.",
  className,
  luminous = true,
}: MarkProps & { tagline?: string | null }) {
  return (
    <div
      className={`flex flex-col items-center ${className ?? ""}`}
      role="img"
      aria-label={`AAVAR${tagline ? ` — ${tagline}` : ""}`}
    >
      <AavarMark size={size} luminous={luminous} />
      <AavarWordmark size={size * 0.29} className="mt-[0.22em]" />
      {tagline ? (
        <span
          className="mt-[0.5em] font-mono uppercase text-[color:var(--ash)]"
          style={{
            fontSize: Math.max(8, size * 0.082),
            letterSpacing: "0.42em",
            // The tracking is applied to the right of the last glyph too, which
            // visually shifts a centred line left. Nudge it back.
            textIndent: "0.42em",
          }}
        >
          {tagline}
        </span>
      ) : null}
    </div>
  );
}

/** Horizontal lockup for the sticky header, where vertical space is the constraint. */
export function AavarInline({ size = 26, className }: MarkProps) {
  return (
    <span className={`inline-flex items-center gap-[0.6em] ${className ?? ""}`}>
      <AavarMark size={size * 1.32} />
      <AavarWordmark size={size * 0.62} />
      <span className="sr-only">AAVAR — home</span>
    </span>
  );
}
