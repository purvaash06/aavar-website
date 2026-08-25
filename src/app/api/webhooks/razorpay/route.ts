import { NextResponse } from "next/server";
import { getOrder, getOrderByRazorpayId, updateOrder } from "@/lib/orders-store";
import { commitStock, releaseStock } from "@/lib/stock-store";
import { verifyWebhook } from "@/lib/razorpay";
import { sendOrderConfirmation } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * Razorpay webhook — the only thing in this codebase that may mark an order
 * paid, and the only thing that may turn a hold into a sale.
 *
 * Everything about this handler assumes it will be called more than once for
 * the same payment. Razorpay retries on any non-2xx and can deliver duplicates
 * on success; `commitStock` is idempotent and the status writes are
 * write-the-same-value, so a replay is a no-op.
 *
 * It also always answers 200 once the signature is valid, even on an internal
 * failure — with one deliberate exception below. A 500 makes Razorpay retry the
 * same broken thing every few minutes for a day.
 *
 * Configure at: Razorpay Dashboard → Settings → Webhooks
 *   URL     https://<your-domain>/api/webhooks/razorpay
 *   Events  payment.captured, payment.failed, order.paid
 *   Secret  must match RAZORPAY_WEBHOOK_SECRET
 */
export async function POST(request: Request) {
  // The raw text, not the parsed object: re-serialising JSON changes key order
  // and whitespace and the HMAC stops matching.
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyWebhook(raw, signature)) {
    // 400, not 401 — this is a malformed or forged delivery, and Razorpay
    // should not retry it.
    console.warn("[webhook] rejected: bad signature");
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; notes?: Record<string, string> } };
      order?: { entity?: { id?: string; receipt?: string } };
    };
  };

  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Malformed payload." }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  const kind = event.event ?? "";

  /**
   * Find our order.
   *
   * Three routes, in order of reliability: the notes we set at creation, the
   * receipt on the Razorpay order, then Razorpay's own order id against our
   * stored copy. Notes have been known to be absent on some event types, which
   * is exactly why the receipt carries our uuid too.
   */
  const orderId =
    payment?.notes?.orderId ??
    event.payload?.order?.entity?.receipt ??
    undefined;

  let order = orderId ? await getOrder(orderId) : null;

  if (!order && payment?.order_id) {
    order = await getOrderByRazorpayId(payment.order_id);
  }

  if (!order) {
    // Nothing to do, and nothing Razorpay can fix by retrying.
    console.warn("[webhook] no matching order", { kind, orderId, rzp: payment?.order_id });
    return NextResponse.json({ ok: true, matched: false });
  }

  /* ── Success ──────────────────────────────────────────────────────────── */

  if (kind === "payment.captured" || kind === "order.paid") {
    let committed: Awaited<ReturnType<typeof commitStock>>;

    try {
      committed = await commitStock(order.id);
    } catch (error) {
      // The one case worth a retry: the database was unreachable, so the units
      // are still held and a later delivery can still convert them correctly.
      console.error("[webhook] commit failed, asking for a retry", order.token, error);
      return NextResponse.json({ error: "Retry." }, { status: 503 });
    }

    if (committed === "already") {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const updated = await updateOrder(order.id, {
      paymentStatus: "paid",
      status: "confirmed",
      razorpayPaymentId: payment?.id,
    });

    /**
     * Stock ran out while the payment was in flight — a slow UPI redirect
     * against a hold that had already expired. The money is captured and the
     * units are not there.
     *
     * Left as a paid, confirmed order and flagged on the admin board, because
     * the resolution is a human one: refund, or cut one more. Silently
     * refunding a customer who thinks they bought something is worse.
     */
    if (committed === "oversold") {
      console.error("[webhook] OVERSOLD — needs a human", order.token, order.id);
    }

    if (updated) await sendOrderConfirmation(updated);

    return NextResponse.json({ ok: true, committed });
  }

  /* ── Failure ──────────────────────────────────────────────────────────── */

  if (kind === "payment.failed") {
    // Hand the units straight back rather than waiting out the hold. During a
    // 24-unit drop, fifteen minutes of a phantom-held last size is a real sale.
    await releaseStock(order.id);
    await updateOrder(order.id, { paymentStatus: "failed", status: "cancelled" });
    return NextResponse.json({ ok: true, released: true });
  }

  // Some other subscribed event. Acknowledged so it isn't retried.
  return NextResponse.json({ ok: true, ignored: kind });
}
