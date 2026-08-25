"use client";

import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/currency";
import { commerce } from "@/lib/brand";
import { trackAddToCart, trackViewItem } from "@/lib/track";
import type { Product, Size, VariantStock } from "@/lib/types";

/**
 * Size selection and add-to-bag.
 *
 * Receives a stock snapshot rendered on the server, so the first paint already
 * knows which sizes are gone — no skeleton, no flash of a selectable size that
 * turns out to be sold out.
 *
 * That snapshot is a moment in time. It is *not* what enforces the cap: the
 * reservation at checkout is. So a size that sells out while this page is open
 * fails at checkout with a clear message rather than being silently prevented
 * here, and the page refreshes its numbers when the tab regains focus.
 */

type Props = {
  product: Product;
  /** size → availability, from the server. */
  stock: Record<string, Pick<VariantStock, "available" | "allocated" | "sold">>;
  sizes: readonly Size[];
};

const SCARCE_AT = 4;

export function ProductBuy({ product, stock, sizes }: Props) {
  const { add } = useCart();
  const [selected, setSelected] = useState<Size | null>(null);
  const [live, setLive] = useState(stock);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    trackViewItem({
      slug: product.slug,
      name: product.name,
      price: product.price,
      quantity: 1,
    });
  }, [product]);

  /**
   * Re-read stock when the tab comes back. Someone who opened five product
   * pages during the launch push and comes back twenty minutes later should
   * not be looking at twenty-minute-old availability.
   */
  useEffect(() => {
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/stock?slug=${product.slug}`, { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { sizes?: typeof stock };
        if (data.sizes) setLive(data.sizes);
      } catch {
        /* Keep showing the server's numbers. */
      }
    };

    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [product.slug, stock]);

  const chosen = selected ? live[selected] : undefined;
  const soldOutEverywhere = sizes.every((s) => (live[s]?.available ?? 0) <= 0);

  function onAdd() {
    if (!selected) {
      setNotice("Choose a size first.");
      return;
    }
    if ((live[selected]?.available ?? 0) <= 0) {
      setNotice(`Size ${selected} is gone.`);
      return;
    }

    add(product.slug, selected, 1);
    trackAddToCart({
      slug: product.slug,
      name: product.name,
      price: product.price,
      quantity: 1,
      size: selected,
    });
    setNotice("");
  }

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <span className="num text-2xl text-bone">{inr(product.price)}</span>
        {product.compareAt && (
          <span className="num text-sm text-ash line-through">{inr(product.compareAt)}</span>
        )}
        <span className="label-sm text-ash">incl. taxes</span>
      </div>

      <fieldset className="mt-9" disabled={soldOutEverywhere}>
        <legend className="label text-bone">
          Size
          {chosen && chosen.available > 0 && chosen.available <= SCARCE_AT && (
            <span className="num ml-3 text-noor">{chosen.available} left</span>
          )}
        </legend>

        <div className="mt-4 flex flex-wrap gap-2">
          {sizes.map((size) => {
            const available = live[size]?.available ?? 0;
            const gone = available <= 0;

            return (
              <button
                key={size}
                type="button"
                disabled={gone}
                aria-pressed={selected === size}
                onClick={() => {
                  setSelected(size);
                  setNotice("");
                }}
                className={`num label relative min-w-14 border px-4 py-3.5 transition-colors ${
                  gone
                    ? "cursor-not-allowed border-slate text-ash/35"
                    : selected === size
                      ? "border-noor bg-noor text-void"
                      : "border-slate text-bone hover:border-bone"
                }`}
              >
                {size}
                {gone && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    {/* A struck-through size reads faster than a greyed one. */}
                    <span className="block h-px w-8 rotate-[-24deg] bg-ash/45" />
                  </span>
                )}
                <span className="sr-only">{gone ? " — sold out" : ""}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={onAdd}
        disabled={soldOutEverywhere}
        className="btn btn-noor mt-8 w-full"
      >
        {soldOutEverywhere ? "Sold out" : "Add to bag"}
      </button>

      {notice && (
        <p role="alert" className="label-sm mt-3 text-ember">
          {notice}
        </p>
      )}

      <p className="mt-5 text-xs leading-relaxed text-ash">
        {soldOutEverywhere ? (
          <>This design is fully claimed. It will not be restocked.</>
        ) : (
          <>
            Dispatched in {commerce.dispatchDays}. Free shipping over{" "}
            {inr(commerce.freeShippingAbove)}.
            {commerce.cod.enabled &&
              ` Cash on delivery available with a ${inr(commerce.cod.advance)} advance.`}
          </>
        )}
      </p>
    </div>
  );
}
