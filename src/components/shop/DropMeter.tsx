import { drop } from "@/lib/brand";

/**
 * "142 of 240 claimed."
 *
 * The honest version of a scarcity widget. No countdown, no fake "12 people are
 * viewing this" — just the actual number sold out of the actual allocation,
 * rendered server-side so it is true at paint.
 *
 * The bar is intentionally thin and ungradiented. It is information, not a
 * progress-bar dopamine device.
 */

type Props = {
  sold: number;
  allocated: number;
  /** Larger treatment for the hero. */
  feature?: boolean;
  className?: string;
};

export function DropMeter({ sold, allocated, feature, className }: Props) {
  const pct = allocated > 0 ? Math.min(sold / allocated, 1) : 0;
  const soldOut = allocated > 0 && sold >= allocated;

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-4">
        <p className={feature ? "label text-bone" : "label-sm text-ash"}>
          {soldOut ? (
            <span className="text-ember">DROP 001 — fully claimed</span>
          ) : (
            <>
              <span className="num text-noor">{sold}</span>
              <span className="text-ash"> of </span>
              <span className="num">{allocated}</span>
              <span className="text-ash"> claimed</span>
            </>
          )}
        </p>
        <p className="label-sm text-ash">
          {drop.designs} designs · {drop.unitsPerDesign} each
        </p>
      </div>

      <div
        className="mt-3 h-px w-full bg-slate"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={allocated}
        aria-valuenow={sold}
        aria-label={`${sold} of ${allocated} pieces claimed`}
      >
        <div
          className={`h-px transition-[width] duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            soldOut ? "bg-ember" : "bg-noor"
          }`}
          style={{ width: `${Math.max(pct * 100, sold > 0 ? 1.5 : 0)}%` }}
        />
      </div>
    </div>
  );
}
