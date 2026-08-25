"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import { getProduct } from "@/data/catalogue";
import { commerce, brand } from "@/lib/brand";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/currency";
import { INDIAN_STATES } from "@/lib/states";
import { trackBeginCheckout } from "@/lib/track";
import type { PaymentMode } from "@/lib/types";

/**
 * Checkout.
 *
 * One page, no steps. On a ten-piece drop with an average order of one or two
 * items, a multi-step checkout adds taps and drop-off and buys nothing.
 *
 * The money shown here is computed from the bundled catalogue for
 * responsiveness, but the server re-prices on submit and its numbers win. If
 * they differ the difference is shown, never silently charged.
 */

type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; contact: string; email?: string };
  notes: Record<string, string>;
  theme: { color: string; backdrop_color?: string };
  handler: (response: RazorpayResponse) => void;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

export function CheckoutForm() {
  const router = useRouter();
  const { lines, subtotal, units, clear, ready } = useCart();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("prepaid");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);

  const shipping = subtotal >= commerce.freeShippingAbove ? 0 : commerce.shippingFee;
  const total = subtotal + shipping;
  const codAdvance = Math.min(commerce.cod.advance, total);
  const codTooBig = total > commerce.cod.maxOrderValue;

  /**
   * COD stops being offered above the cap. Derived rather than corrected in an
   * effect: if the bag grows past the limit while "cash on delivery" is
   * selected, the selection is simply overridden for as long as that is true,
   * and comes back if the customer removes something.
   */
  const mode: PaymentMode = codTooBig ? "prepaid" : paymentMode;
  const dueNow = mode === "cod" ? codAdvance : total;
  const onDelivery = mode === "cod" ? total - codAdvance : 0;

  // An empty bag on this page means the order went through in another tab, or
  // the customer removed everything. Either way there is nothing to check out.
  useEffect(() => {
    if (ready && lines.length === 0) router.replace("/drop/001");
  }, [ready, lines.length, router]);

  useEffect(() => {
    if (!ready || lines.length === 0) return;
    trackBeginCheckout(
      lines.flatMap((l) => {
        const p = getProduct(l.slug);
        return p
          ? [{ slug: p.slug, name: p.name, price: p.price, quantity: l.quantity, size: l.size }]
          : [];
      }),
      total,
    );
    // Once per bag composition, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, lines.length]);

  function fail(message: string) {
    setError(message);
    setBusy(false);
    // Move focus so a screen reader and a phone user both land on the problem.
    requestAnimationFrame(() => errorRef.current?.scrollIntoView({ block: "center" }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");

    let response: Response;
    try {
      response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name, phone, email: email || undefined },
          address: { line1, line2: line2 || undefined, city, state, pincode },
          lines,
          paymentMode: mode,
          source: typeof document !== "undefined" ? document.referrer.slice(0, 60) : undefined,
        }),
      });
    } catch {
      fail("Network trouble. Check your connection and try again.");
      return;
    }

    const data = (await response.json()) as Record<string, unknown>;

    if (!response.ok) {
      fail((data.error as string) ?? "Something went wrong. Please try again.");
      return;
    }

    /* Gateway not configured yet — the order and the stock hold are real, and
     * the confirmation page explains how to pay. */
    if (data.payment === "unconfigured") {
      clear();
      router.push(`/order/${data.orderId as string}`);
      return;
    }

    const orderId = data.orderId as string;

    /**
     * The gateway script never arrived — an ad blocker, a corporate network, a
     * dropped request. The order row exists and stock is held, so release it
     * rather than leaving the customer's own sizes locked for fifteen minutes
     * while they retry.
     */
    if (!window.Razorpay) {
      void fetch("/api/checkout/abandon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
        keepalive: true,
      });
      fail(
        "The payment window couldn't load — an ad blocker or your network may be blocking it. Disable it and try again, or message us on WhatsApp and we'll take the order by hand.",
      );
      return;
    }

    const checkout = new window.Razorpay({
      key: data.keyId as string,
      amount: data.amount as number,
      currency: "INR",
      name: brand.name,
      description:
        mode === "cod"
          ? `${data.token as string} — COD advance`
          : `${data.token as string} — DROP 001`,
      order_id: data.razorpayOrderId as string,
      prefill: { name, contact: phone, email: email || undefined },
      notes: { orderId, token: data.token as string },
      theme: { color: "#c8a44d", backdrop_color: "#08080a" },

      handler: () => {
        /* The payment is *not* confirmed here — the webhook confirms it. This
         * only decides which page the customer lands on. The tracker polls and
         * flips to confirmed the moment the webhook lands. */
        clear();
        router.push(`/order/${orderId}`);
      },

      modal: {
        ondismiss: () => {
          setBusy(false);
          // Hand the held units straight back rather than waiting out the hold.
          void fetch("/api/checkout/abandon", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId }),
            keepalive: true,
          });
          setError("Payment cancelled. Your bag is still here.");
        },
      },
    });

    checkout.open();
  }

  if (!ready || lines.length === 0) {
    return <div className="shell py-40 text-center text-sm text-ash">Loading your bag…</div>;
  }

  return (
    <>
      {/* afterInteractive, not lazyOnload: this is the checkout page, the sheet
          is the entire point of it, and lazyOnload waits for everything else
          first. */}
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <form onSubmit={submit} className="grid gap-12 lg:grid-cols-[1fr_24rem] lg:gap-16" noValidate>
        <div>
          {/* ── Contact ──────────────────────────────────────────────────── */}
          <fieldset>
            <legend className="label text-noor">Contact</legend>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="label-sm text-ash">
                  Full name
                </label>
                <input
                  id="co-name"
                  className="field mt-2"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                  maxLength={80}
                />
              </div>

              <div>
                <label htmlFor="co-phone" className="label-sm text-ash">
                  Mobile
                </label>
                <input
                  id="co-phone"
                  className="field num mt-2"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="98765 43210"
                  required
                />
                <p className="mt-2 text-xs text-ash">For delivery updates on WhatsApp.</p>
              </div>

              <div>
                <label htmlFor="co-email" className="label-sm text-ash">
                  Email <span className="text-ash/60">(optional)</span>
                </label>
                <input
                  id="co-email"
                  type="email"
                  className="field mt-2"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@email.com"
                />
                <p className="mt-2 text-xs text-ash">Order confirmation and tracking link.</p>
              </div>
            </div>
          </fieldset>

          {/* ── Address ──────────────────────────────────────────────────── */}
          <fieldset className="mt-12">
            <legend className="label text-noor">Delivery address</legend>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-line1" className="label-sm text-ash">
                  Flat / house, street
                </label>
                <input
                  id="co-line1"
                  className="field mt-2"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  autoComplete="address-line1"
                  required
                  maxLength={200}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-line2" className="label-sm text-ash">
                  Area, landmark <span className="text-ash/60">(optional)</span>
                </label>
                <input
                  id="co-line2"
                  className="field mt-2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  autoComplete="address-line2"
                  maxLength={200}
                />
              </div>

              <div>
                <label htmlFor="co-pin" className="label-sm text-ash">
                  PIN code
                </label>
                <input
                  id="co-pin"
                  className="field num mt-2"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                />
              </div>

              <div>
                <label htmlFor="co-city" className="label-sm text-ash">
                  City
                </label>
                <input
                  id="co-city"
                  className="field mt-2"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  autoComplete="address-level2"
                  required
                  maxLength={80}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-state" className="label-sm text-ash">
                  State
                </label>
                <select
                  id="co-state"
                  className="field mt-2"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  autoComplete="address-level1"
                  required
                >
                  <option value="">Choose a state</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* ── Payment ──────────────────────────────────────────────────── */}
          <fieldset className="mt-12">
            <legend className="label text-noor">Payment</legend>

            <div className="mt-6 grid gap-3">
              <label
                className={`flex cursor-pointer gap-4 border p-5 transition-colors ${
                  mode === "prepaid" ? "border-noor bg-smoke" : "border-slate"
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value="prepaid"
                  checked={mode === "prepaid"}
                  onChange={() => setPaymentMode("prepaid")}
                  className="mt-1 accent-[var(--color-noor)]"
                />
                <span>
                  <span className="label block text-bone">Pay now</span>
                  <span className="mt-2 block text-sm text-ash">
                    UPI, cards, net banking or wallet. {inr(total)} in full.
                  </span>
                </span>
              </label>

              {commerce.cod.enabled && (
                <label
                  className={`flex gap-4 border p-5 transition-colors ${
                    codTooBig
                      ? "cursor-not-allowed border-slate opacity-45"
                      : mode === "cod"
                        ? "cursor-pointer border-noor bg-smoke"
                        : "cursor-pointer border-slate"
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={mode === "cod"}
                    onChange={() => setPaymentMode("cod")}
                    disabled={codTooBig}
                    className="mt-1 accent-[var(--color-noor)]"
                  />
                  <span>
                    <span className="label block text-bone">Cash on delivery</span>
                    <span className="mt-2 block text-sm text-ash">
                      {codTooBig ? (
                        <>
                          Not available above {inr(commerce.cod.maxOrderValue)}. Please pay online
                          for this order.
                        </>
                      ) : (
                        <>
                          Pay a {inr(codAdvance)} advance now to confirm the order, and{" "}
                          {inr(total - codAdvance)} in cash to the courier.
                        </>
                      )}
                    </span>
                  </span>
                </label>
              )}
            </div>

            {mode === "cod" && !codTooBig && (
              <p className="mt-4 text-xs leading-relaxed text-ash">
                The advance is deducted from your total, not added to it. It exists because every
                undelivered COD parcel costs a small brand both shipping legs — and this drop is
                240 pieces, not 240,000.
              </p>
            )}
          </fieldset>
        </div>

        {/* ── Summary ────────────────────────────────────────────────────── */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="panel p-6">
            <h2 className="label text-bone">
              Your bag <span className="num ml-2 text-noor">{units}</span>
            </h2>

            <ul className="mt-5 space-y-4 border-b border-slate pb-5">
              {lines.map((line) => {
                const product = getProduct(line.slug);
                if (!product) return null;
                return (
                  <li key={`${line.slug}:${line.size}`} className="flex justify-between gap-4">
                    <span className="min-w-0 text-sm">
                      <span className="label block text-bone">{product.name}</span>
                      <span className="label-sm mt-1.5 block text-ash">
                        {line.size}
                        {line.quantity > 1 ? ` · ×${line.quantity}` : ""}
                      </span>
                    </span>
                    <span className="num shrink-0 text-sm text-bone">
                      {inr(product.price * line.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <dl className="mt-5 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ash">Subtotal</dt>
                <dd className="num text-bone">{inr(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Shipping</dt>
                <dd className="num text-bone">{shipping === 0 ? "Free" : inr(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate pt-3">
                <dt className="label text-bone">Total</dt>
                <dd className="num text-base text-bone">{inr(total)}</dd>
              </div>

              {mode === "cod" && !codTooBig && (
                <>
                  <div className="flex justify-between pt-1">
                    <dt className="text-ash">Paying now</dt>
                    <dd className="num text-noor">{inr(dueNow)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-ash">On delivery, in cash</dt>
                    <dd className="num text-bone">{inr(onDelivery)}</dd>
                  </div>
                </>
              )}
            </dl>

            {/* Never gated on the gateway script having loaded: if it hasn't,
                submit() says so in words and releases the hold. A permanently
                disabled Pay button with no explanation is the worst possible
                failure on this page. */}
            <button type="submit" disabled={busy} className="btn btn-noor mt-7 w-full">
              {busy
                ? "Holding your pieces…"
                : mode === "cod"
                  ? `Pay ${inr(dueNow)} advance`
                  : `Pay ${inr(total)}`}
            </button>

            {error && (
              <p ref={errorRef} role="alert" className="mt-4 text-sm leading-relaxed text-ember">
                {error}
              </p>
            )}

            <p className="mt-5 text-xs leading-relaxed text-ash">
              Your size is held for {commerce.holdMinutes} minutes while you pay. By ordering you
              accept our{" "}
              <Link href="/policies/terms" className="text-bone underline underline-offset-4">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/policies/returns" className="text-bone underline underline-offset-4">
                returns policy
              </Link>
              .
            </p>
          </div>
        </aside>
      </form>
    </>
  );
}
