"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { getProduct } from "@/data/catalogue";
import { commerce } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/currency";
import { ProductArt } from "@/components/brand/ProductArt";

/**
 * The bag, as a right-hand drawer.
 *
 * Opens on add-to-cart, because on a ten-piece drop the bag is also the
 * "what have I claimed" view and burying it behind a header click costs
 * add-to-cart rate.
 *
 * Prices shown here come from the bundled catalogue. They are recomputed on the
 * server at checkout, and the checkout page surfaces any difference rather than
 * silently charging a different number.
 */
export function CartDrawer() {
  const { lines, isOpen, close, setQuantity, remove, subtotal, units } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape to close, and lock the page behind the drawer.
  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;

      // Trap focus: a drawer that lets you tab into the frozen page behind it
      // is unusable with a keyboard.
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, close]);

  const shipping = subtotal >= commerce.freeShippingAbove ? 0 : commerce.shippingFee;
  const shortfall = commerce.freeShippingAbove - subtotal;

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-void/70 backdrop-blur-sm transition-opacity duration-500 ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={close}
        aria-hidden="true"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Your bag"
        aria-hidden={!isOpen}
        className={`fixed right-0 top-0 z-[61] flex h-dvh w-full max-w-[27rem] flex-col border-l border-slate bg-void transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        // Keeps the drawer out of the tab order entirely while closed. React 19
        // takes `inert` as a real boolean — an empty string reads as false.
        inert={!isOpen}
      >
        <div className="flex items-center justify-between border-b border-slate px-6 py-5">
          <h2 className="label text-bone">
            Your bag <span className="num ml-2 text-noor">{units}</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            className="label text-ash transition-colors hover:text-bone"
          >
            Close
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="text-sm text-ash">Nothing claimed yet.</p>
            <Link href="/drop/001" onClick={close} className="btn btn-ghost">
              See DROP 001
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto">
              {lines.map((line) => {
                const product = getProduct(line.slug);
                if (!product) return null;

                return (
                  <li
                    key={`${line.slug}:${line.size}`}
                    className="flex gap-4 border-b border-slate p-5"
                  >
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={close}
                      className="w-20 shrink-0"
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      <ProductArt product={product} feature className="aspect-[4/5]" />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={`/product/${product.slug}`}
                          onClick={close}
                          className="label text-bone transition-colors hover:text-noor"
                        >
                          {product.name}
                        </Link>
                        <span className="num shrink-0 text-sm text-bone">
                          {inr(product.price * line.quantity)}
                        </span>
                      </div>

                      <p className="label-sm mt-2 text-ash">
                        Size {line.size} · {product.colourway}
                      </p>

                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center border border-slate">
                          <button
                            type="button"
                            onClick={() => setQuantity(line.slug, line.size, line.quantity - 1)}
                            className="px-3 py-1.5 text-ash transition-colors hover:text-bone"
                            aria-label={`Reduce ${product.name} size ${line.size}`}
                          >
                            −
                          </button>
                          <span className="num min-w-8 text-center text-sm">{line.quantity}</span>
                          <button
                            type="button"
                            onClick={() => setQuantity(line.slug, line.size, line.quantity + 1)}
                            className="px-3 py-1.5 text-ash transition-colors hover:text-bone disabled:opacity-30"
                            disabled={line.quantity >= 4}
                            aria-label={`Add another ${product.name} size ${line.size}`}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => remove(line.slug, line.size)}
                          className="label-sm text-ash transition-colors hover:text-ember"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-slate p-6">
              {shipping > 0 && shortfall > 0 && (
                <p className="label-sm mb-4 text-noor">
                  {inr(shortfall)} more for free shipping
                </p>
              )}

              <div className="flex items-baseline justify-between">
                <span className="label text-ash">Subtotal</span>
                <span className="num text-lg text-bone">{inr(subtotal)}</span>
              </div>
              <p className="mt-2 text-xs text-ash">
                {shipping === 0 ? "Free shipping" : `+ ${inr(shipping)} shipping`} · taxes included
              </p>

              <Link href="/checkout" onClick={close} className="btn btn-noor mt-5 w-full">
                Checkout
              </Link>

              {commerce.cod.enabled && (
                <p className="mt-3 text-center text-xs text-ash">
                  Cash on delivery available with a {inr(commerce.cod.advance)} advance
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
