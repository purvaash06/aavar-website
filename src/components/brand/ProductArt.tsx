import type { Product } from "@/lib/types";

/**
 * Placeholder product imagery.
 *
 * There are no photographs yet, and ten grey rectangles would make the whole
 * storefront read as unfinished — which matters, because this site has to be
 * shown to creators and an investor before the samples arrive.
 *
 * So each design gets a generated plate built from the mark's own vocabulary:
 * the veil (circle), ascension (triangle), consciousness (star), the spark
 * (dot), the path (line). The composition is chosen by the piece's stage in the
 * journey, so a row of products reads as a deliberate sequence rather than as
 * noise, and the garment's colourway drives the field.
 *
 * REPLACE WITH PHOTOGRAPHY. When shots exist, swap this component's body for an
 * <Image> — every caller already passes the product and an aspect ratio, so no
 * other file needs to change.
 */

type Props = {
  product: Product;
  /** Emphasis for hero placements: larger, more contrast. */
  feature?: boolean;
  className?: string;
  priority?: boolean;
};

/** Is the colourway light enough that the composition must be drawn in ink? */
const isLight = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  // Rec. 601 luma — good enough to pick a foreground.
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
};

const STAR =
  "M50 38C51.1 51.4 57.6 58 71 59C57.6 60 51.1 66.6 50 80C48.9 66.6 42.4 60 29 59C42.4 58 48.9 51.4 50 38Z";

export function ProductArt({ product, feature, className, priority }: Props) {
  const light = isLight(product.swatch);
  const ink = light ? "#0D0D10" : "#EDE8DE";
  const gold = "#C8A44D";
  const faint = light ? 0.14 : 0.16;
  const mid = light ? 0.3 : 0.34;

  return (
    <div
      className={`relative overflow-hidden ${className ?? ""}`}
      style={{ backgroundColor: product.swatch }}
    >
      <svg
        viewBox="0 0 100 125"
        className="h-full w-full"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={`${product.name} — ${product.colourway}. Placeholder artwork; photography to follow.`}
        // The first plate on the drop page is above the fold on mobile.
        {...(priority ? { "data-priority": "true" } : {})}
      >
        <g stroke={ink} strokeLinecap="butt" strokeLinejoin="miter">
          {product.stage === "maya" && (
            /* The veil: many rings, nothing resolves. */
            <g opacity={mid}>
              {[10, 18, 26, 34, 42].map((r) => (
                <circle key={r} cx={50} cy={62} r={r} strokeWidth={0.7} opacity={faint * 4} />
              ))}
              <circle cx={50} cy={62} r={26} strokeWidth={1.6} />
            </g>
          )}

          {product.stage === "awareness" && (
            /* One ring, broken. A small light inside it. */
            <>
              <path
                d="M50 34A28 28 0 1 1 49.9 34"
                strokeWidth={1.4}
                opacity={mid}
                strokeDasharray="120 22"
              />
              <path d={STAR} fill={gold} stroke="none" transform="translate(0 3) scale(1)" />
              <path d="M50 6V34" strokeWidth={0.7} opacity={faint * 3} />
            </>
          )}

          {product.stage === "karma" && (
            /* Radiating burn lines through a fractured triangle. */
            <>
              <g opacity={faint * 3.4}>
                {Array.from({ length: 16 }, (_, i) => {
                  const a = (i / 16) * Math.PI * 2;
                  return (
                    <line
                      key={i}
                      x1={50 + Math.cos(a) * 15}
                      y1={62 + Math.sin(a) * 15}
                      x2={50 + Math.cos(a) * 46}
                      y2={62 + Math.sin(a) * 46}
                      strokeWidth={0.6}
                    />
                  );
                })}
              </g>
              <path d="M22 92L50 28L78 92" strokeWidth={1.8} opacity={mid} />
              <circle cx={50} cy={62} r={13} fill={product.swatch} stroke="none" />
              <circle cx={50} cy={62} r={13} strokeWidth={1.4} opacity={mid} />
            </>
          )}

          {product.stage === "becoming" && (
            /* The mark itself, at full scale. The piece the drop is named for. */
            <>
              <path d="M50 18V104" strokeWidth={0.7} opacity={faint * 3} />
              <circle cx={50} cy={64} r={22} strokeWidth={1.5} opacity={mid} />
              <path d="M14 108L50 14L86 108" strokeWidth={2.2} opacity={mid + 0.16} />
              <path d={STAR} fill={gold} stroke="none" transform="translate(0 6) scale(0.94) translate(3 0)" />
              <circle cx={50} cy={104} r={2.4} fill={ink} stroke="none" opacity={mid + 0.2} />
            </>
          )}

          {product.stage === "legacy" && (
            /* Light spreading outward, and the five stages as a column. */
            <>
              <g opacity={faint * 3.2}>
                {Array.from({ length: 28 }, (_, i) => {
                  const a = (i / 28) * Math.PI * 2;
                  return (
                    <line
                      key={i}
                      x1={50 + Math.cos(a) * 20}
                      y1={50 + Math.sin(a) * 20}
                      x2={50 + Math.cos(a) * (i % 2 ? 30 : 42)}
                      y2={50 + Math.sin(a) * (i % 2 ? 30 : 42)}
                      strokeWidth={0.55}
                    />
                  );
                })}
              </g>
              <path d={STAR} fill={gold} stroke="none" transform="translate(0 -9)" />
              <g opacity={mid}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <line
                    key={i}
                    x1={38}
                    y1={92 + i * 6}
                    x2={62 - i * 3}
                    y2={92 + i * 6}
                    strokeWidth={1.1}
                  />
                ))}
              </g>
            </>
          )}
        </g>
      </svg>

      {/* A quiet reminder in-situ that these are not the real shots. Never
          rendered on a feature placement, where it would read as a watermark. */}
      {!feature && (
        <span
          className="label-sm pointer-events-none absolute bottom-3 left-3 select-none"
          style={{ color: ink, opacity: 0.34 }}
        >
          {product.colourway}
        </span>
      )}
    </div>
  );
}
