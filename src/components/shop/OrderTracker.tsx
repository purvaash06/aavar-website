"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AavarMark } from "@/components/brand/Logo";
import { brand, commerce, waLink } from "@/lib/brand";
import { inr } from "@/lib/currency";
import { trackPurchase } from "@/lib/track";
import type { Address, OrderStatus, PaymentMode, PaymentStatus, PricedLine } from "@/lib/types";

/**
 * Confirmation and tracking.
 *
 * The customer almost always arrives here before the webhook does: Razorpay
 * redirects the browser the instant the sheet closes, and the server-to-server
 * confirmation lands a beat later. So this page opens in a "confirming" state
 * and polls until the payment resolves, rather than either lying that the order
 * is confirmed or scaring the customer with a failure that hasn't happened.
 *
 * Polling backs off and stops. An indefinite one-second poll on a page people
 * leave open is a self-inflicted traffic problem on launch day.
 */

type Snapshot = {
  token: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMode: PaymentMode;
  total: number;
  amountDueNow: number;
  amountOnDelivery: number;
  lines: readonly PricedLine[];
  customerName?: string;
  address?: Address;
};

const STAGES: { key: OrderStatus; label: string }[] = [
  { key: "confirmed", label: "Confirmed" },
  { key: "in_production", label: "In production" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
];

export function OrderTracker({ orderId, initial }: { orderId: string; initial: Snapshot }) {
  const [order, setOrder] = useState<Snapshot>(initial);
  const [givenUp, setGivenUp] = useState(false);
  const fired = useRef(false);

  const pending = order.paymentStatus === "pending" && order.status === "awaiting_payment";

  /* Poll only while the payment is unresolved. Intervals widen: the webhook
   * almost always lands within a few seconds, and anything past ~90s is a
   * problem a refresh won't fix. */
  useEffect(() => {
    if (!pending) return;

    let cancelled = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      attempt += 1;

      try {
        const response = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
        if (response.ok && !cancelled) {
          const data = (await response.json()) as Partial<Snapshot>;
          if (data.paymentStatus) setOrder((prev) => ({ ...prev, ...data }));
          if (data.paymentStatus && data.paymentStatus !== "pending") return;
        }
      } catch {
        /* Keep trying — a dropped request during a redirect is normal. */
      }

      if (cancelled) return;

      if (attempt >= 12) {
        setGivenUp(true);
        return;
      }

      timer = setTimeout(poll, Math.min(1500 * attempt, 12_000));
    };

    timer = setTimeout(poll, 1800);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId, pending]);

  /* Fire Purchase once, only on a genuinely paid order. Firing on arrival
   * would count abandoned payments as revenue and poison the ROAS the whole
   * Day 3 push is judged on. */
  useEffect(() => {
    if (fired.current || order.paymentStatus !== "paid") return;
    fired.current = true;
    trackPurchase({
      token: order.token,
      value: order.total,
      paymentMode: order.paymentMode,
      items: order.lines.map((l) => ({
        slug: l.slug,
        name: l.name,
        price: l.unitPrice,
        quantity: l.quantity,
        size: l.size,
      })),
    });
  }, [order]);

  const paid = order.paymentStatus === "paid";
  const failed = order.paymentStatus === "failed" || order.status === "cancelled";
  const currentStage = STAGES.findIndex((s) => s.key === order.status);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center text-center">
        <AavarMark size={64} luminous={paid} className={paid ? "text-bone" : "text-ash"} />

        <p className="label mt-8 text-ash">
          {paid ? "Order confirmed" : failed ? "Payment not completed" : "Confirming your payment"}
        </p>
        <h1 className="display-sm mt-4">{order.token}</h1>

        {paid && (
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
            {order.customerName ? `${order.customerName.split(" ")[0]} — ` : ""}you&rsquo;re in.
            Your pieces are allocated and we dispatch in {commerce.dispatchDays}.
            {order.paymentMode === "cod" && (
              <>
                {" "}
                Keep <span className="num text-bone">{inr(order.amountOnDelivery)}</span> in cash
                ready for the courier.
              </>
            )}
          </p>
        )}

        {pending && !givenUp && (
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
            This usually takes a few seconds. Your pieces are held — you don&rsquo;t need to do
            anything.
          </p>
        )}

        {pending && givenUp && (
          <div className="panel mt-7 w-full p-6 text-left">
            <p className="label text-noor">Still confirming</p>
            <p className="mt-3 text-sm leading-relaxed text-ash">
              If the money left your account, the order is safe — send us{" "}
              <span className="num text-bone">{order.token}</span> on WhatsApp and we&rsquo;ll
              confirm it by hand. If it didn&rsquo;t, nothing was charged.
            </p>
            <a
              href={waLink(`Hi ${brand.name} — checking on order ${order.token}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost mt-5"
            >
              Message on WhatsApp
            </a>
          </div>
        )}

        {failed && (
          <div className="panel mt-7 w-full p-6 text-left">
            <p className="text-sm leading-relaxed text-ash">
              Nothing was charged and the pieces went back into the drop. If you still want them,
              they may still be there.
            </p>
            <Link href="/drop/001" className="btn btn-ghost mt-5">
              Back to DROP 001
            </Link>
          </div>
        )}
      </div>

      {/* ── Progress ─────────────────────────────────────────────────────── */}
      {paid && (
        <ol className="mt-14 grid gap-px border border-slate bg-slate sm:grid-cols-4">
          {STAGES.map((stage, i) => {
            const done = currentStage >= i;
            return (
              <li key={stage.key} className="bg-void p-5">
                <span
                  className={`block h-px w-8 ${done ? "bg-noor" : "bg-slate"}`}
                  aria-hidden="true"
                />
                <span className={`label-sm mt-4 block ${done ? "text-bone" : "text-ash/50"}`}>
                  {stage.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {/* ── Contents ─────────────────────────────────────────────────────── */}
      <div className="panel mt-8 p-6">
        <h2 className="label text-bone">What you claimed</h2>

        <ul className="mt-5 space-y-4 border-b border-slate pb-5">
          {order.lines.map((line) => (
            <li key={line.sku} className="flex justify-between gap-4">
              <span className="min-w-0">
                <Link
                  href={`/product/${line.slug}`}
                  className="label block text-bone transition-colors hover:text-noor"
                >
                  {line.name}
                </Link>
                <span className="label-sm mt-1.5 block text-ash">
                  Size {line.size}
                  {line.quantity > 1 ? ` · ×${line.quantity}` : ""}
                </span>
              </span>
              <span className="num shrink-0 text-sm text-bone">{inr(line.lineTotal)}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <dt className="label text-bone">Total</dt>
            <dd className="num text-bone">{inr(order.total)}</dd>
          </div>
          {order.paymentMode === "cod" ? (
            <>
              <div className="flex justify-between">
                <dt className="text-ash">Advance paid</dt>
                <dd className="num text-noor">{inr(order.amountDueNow)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ash">Due to the courier, in cash</dt>
                <dd className="num text-bone">{inr(order.amountOnDelivery)}</dd>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <dt className="text-ash">Paid online</dt>
              <dd className="num text-bone">{paid ? inr(order.amountDueNow) : "—"}</dd>
            </div>
          )}
        </dl>

        {order.address && (
          <div className="mt-6 border-t border-slate pt-5">
            <h3 className="label-sm text-ash">Delivering to</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-bone">
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}, {order.address.state}{" "}
              <span className="num">{order.address.pincode}</span>
            </p>
          </div>
        )}
      </div>

      <p className="mt-8 text-center text-xs leading-relaxed text-ash">
        Save this page — it&rsquo;s your tracker. Questions? WhatsApp{" "}
        {brand.whatsappDisplay} quoting <span className="num text-bone">{order.token}</span>.
      </p>
    </div>
  );
}
