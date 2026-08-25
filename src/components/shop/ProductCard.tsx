import Link from "next/link";
import { ProductArt } from "@/components/brand/ProductArt";
import { inr } from "@/lib/currency";
import type { Product } from "@/lib/types";
import type { ProductStock } from "@/lib/stock-store";

/**
 * One design in a grid.
 *
 * The scarcity line is the point of this card. It is computed from real stock,
 * and it says nothing at all when there is plenty left — a "23 LEFT" badge on
 * an untouched design is the artificial scarcity the brand explicitly refuses.
 * It only speaks when the number is genuinely low.
 */

type Props = {
  product: Product;
  stock?: ProductStock;
  priority?: boolean;
};

/** Below this many units remaining, the count is worth saying out loud. */
const SCARCE_AT = 8;

export function ProductCard({ product, stock, priority }: Props) {
  const soldOut = stock?.soldOut ?? false;
  const left = stock?.available ?? 0;
  const scarce = !soldOut && stock !== undefined && left > 0 && left <= SCARCE_AT;

  return (
    <article className="group relative">
      <Link href={`/product/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative overflow-hidden">
          <ProductArt
            product={product}
            priority={priority}
            className="aspect-[4/5] transition-transform duration-[1.2s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
          />

          {soldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-void/72">
              <span className="label border border-ember px-4 py-2.5 text-ember">Sold out</span>
            </div>
          )}

          {scarce && (
            <span className="num label-sm absolute right-3 top-3 bg-void/85 px-2.5 py-1.5 text-noor backdrop-blur-sm">
              {left} left
            </span>
          )}
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="label text-bone transition-colors group-hover:text-noor">
              {product.name}
            </h3>
            <p className="mt-2 text-sm leading-snug text-ash">{product.tagline}</p>
          </div>

          <div className="shrink-0 text-right">
            <span className="num text-sm text-bone">{inr(product.price)}</span>
            {product.compareAt && (
              <span className="num ml-2 text-xs text-ash line-through">
                {inr(product.compareAt)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
