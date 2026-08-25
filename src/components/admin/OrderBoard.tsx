"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { inr } from "@/lib/currency";
import { brand, waLink } from "@/lib/brand";
import type { Order, OrderStatus } from "@/lib/types";

/**
 * The order book.
 *
 * Built for a phone, because during a launch the person fulfilling orders is
 * not at a desk. Each order is a card rather than a table row, the next action
 * is a single tap, and the customer's WhatsApp is one tap away with the order
 * number already in the message.
 */

const FLOW: OrderStatus[] = ["confirmed", "in_production", "dispatched", "delivered"];

const LABEL: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  in_production: "In production",
  dispatched: "Dispatched",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rto: "Returned (RTO)",
};

const TONE: Record<OrderStatus, string> = {
  awaiting_payment: "text-ash",
  confirmed: "text-noor",
  in_production: "text-noor",
  dispatched: "text-bone",
  delivered: "text-ok",
  cancelled: "text-ash/50",
  rto: "text-ember",
};

export function OrderBoard({ orders, className }: { orders: Order[]; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<"live" | "all">("live");

  /* "Live" hides the noise: an abandoned checkout creates a cancelled order,
   * and during a launch push those outnumber the real ones. */
  const visible = orders.filter((o) =>
    filter === "all"
      ? true
      : o.paymentStatus === "paid" || o.status === "awaiting_payment",
  );

  async function move(order: Order, status: OrderStatus) {
    setBusy(order.id);
    try {
      await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, status }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function markPaid(order: Order) {
    setBusy(order.id);
    try {
      await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, markPaid: true }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={className}>
      <div className="flex gap-2">
        {(["live", "all"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`label border px-4 py-2 transition-colors ${
              filter === f ? "border-noor text-noor" : "border-slate text-ash hover:text-bone"
            }`}
          >
            {f === "live" ? "Live" : `All (${orders.length})`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 border border-slate p-8 text-center text-sm text-ash">
          No orders yet.
        </p>
      ) : (
        <ul className="mt-5 grid gap-px border border-slate bg-slate">
          {visible.map((order) => {
            const stageIndex = FLOW.indexOf(order.status);
            const next = stageIndex >= 0 ? FLOW[stageIndex + 1] : undefined;
            const unpaid = order.paymentStatus !== "paid";

            return (
              <li key={order.id} className="bg-void p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3">
                      <span className="num text-base text-bone">{order.token}</span>
                      <span className={`label-sm ${TONE[order.status]}`}>
                        {LABEL[order.status]}
                      </span>
                      {order.paymentMode === "cod" && (
                        <span className="label-sm border border-slate px-2 py-1 text-ash">
                          COD
                        </span>
                      )}
                      {unpaid && order.status === "awaiting_payment" && (
                        <span className="label-sm text-ember">unpaid</span>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm text-bone">
                      {order.customer.name}
                      <span className="num ml-3 text-ash">{order.customer.phone}</span>
                    </p>

                    <p className="mt-1.5 text-xs leading-relaxed text-ash">
                      {order.address.line1}
                      {order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.city},{" "}
                      {order.address.state} <span className="num">{order.address.pincode}</span>
                    </p>

                    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                      {order.lines.map((line) => (
                        <li key={line.sku} className="label-sm text-ash">
                          {line.name} · <span className="num text-bone">{line.size}</span>
                          {line.quantity > 1 && <span className="num"> ×{line.quantity}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-right">
                    <p className="num text-base text-bone">{inr(order.total)}</p>
                    {order.amountOnDelivery > 0 && (
                      <p className="label-sm mt-1.5 text-noor">
                        {inr(order.amountOnDelivery)} in cash
                      </p>
                    )}
                    <p className="label-sm mt-1.5 text-ash">
                      {new Date(order.placedAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate pt-4">
                  {unpaid && order.status === "awaiting_payment" && (
                    <button
                      type="button"
                      onClick={() => markPaid(order)}
                      disabled={busy === order.id}
                      className="label border border-ok px-3 py-2 text-ok transition-opacity hover:opacity-70 disabled:opacity-40"
                    >
                      Mark paid
                    </button>
                  )}

                  {next && !unpaid && (
                    <button
                      type="button"
                      onClick={() => move(order, next)}
                      disabled={busy === order.id}
                      className="label border border-noor px-3 py-2 text-noor transition-opacity hover:opacity-70 disabled:opacity-40"
                    >
                      → {LABEL[next]}
                    </button>
                  )}

                  {order.status === "dispatched" && (
                    <button
                      type="button"
                      onClick={() => move(order, "rto")}
                      disabled={busy === order.id}
                      className="label border border-slate px-3 py-2 text-ash transition-colors hover:text-ember disabled:opacity-40"
                    >
                      Mark RTO
                    </button>
                  )}

                  <a
                    href={waLink(
                      `Hi ${order.customer.name.split(" ")[0]} — this is ${brand.name} about order ${order.token}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label border border-slate px-3 py-2 text-ash transition-colors hover:text-bone"
                  >
                    WhatsApp
                  </a>

                  <a
                    href={`/order/${order.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label border border-slate px-3 py-2 text-ash transition-colors hover:text-bone"
                  >
                    Tracker
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
