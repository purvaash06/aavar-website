import { NextResponse } from "next/server";
import { getProduct } from "@/data/catalogue";
import { createOrder, updateOrder } from "@/lib/orders-store";
import { parseLines, priceCart } from "@/lib/pricing";
import { createRazorpayOrder, isLive, publicKeyId } from "@/lib/razorpay";
import { reserveStock, releaseStock } from "@/lib/stock-store";
import { parseVariantId, type Address, type PaymentMode } from "@/lib/types";

/** Every request creates a row and holds stock; caching one would double both. */
export const dynamic = "force-dynamic";

const MOBILE = /^[6-9]\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PINCODE = /^[1-9]\d{5}$/;

/**
 * Start a checkout.
 *
 * The order of operations is the whole design:
 *
 *   1. Validate who and where.
 *   2. Re-price from the catalogue. Whatever the client said about money is
 *      discarded (see priceCart).
 *   3. Write the order row *before* any money or stock moves, so a failure
 *      after this point leaves something to reconcile against rather than a
 *      payment with no order behind it.
 *   4. Reserve stock atomically, all-or-nothing. This is the step that makes
 *      "24 per design" true. If it fails, the order is released and cancelled
 *      and the customer is told which piece ran out — by name, not "something
 *      went wrong".
 *   5. Only then ask Razorpay for an order, for the amount due *now* — the full
 *      total for prepaid, the advance for COD.
 *
 * Note what is deliberately absent: nothing here marks anything paid. That is
 * the webhook's job, and only the webhook's.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  /* ── Who ──────────────────────────────────────────────────────────────── */

  const customer = (body.customer ?? {}) as Record<string, unknown>;
  const name = typeof customer.name === "string" ? customer.name.trim() : "";
  const phone =
    typeof customer.phone === "string" ? customer.phone.replace(/\D/g, "").slice(-10) : "";
  const email = typeof customer.email === "string" ? customer.email.trim().toLowerCase() : "";

  if (name.length < 2) {
    return NextResponse.json({ error: "We need a name for the order." }, { status: 400 });
  }
  if (!MOBILE.test(phone)) {
    return NextResponse.json({ error: "That mobile number doesn't look right." }, { status: 400 });
  }
  if (email && !EMAIL.test(email)) {
    return NextResponse.json({ error: "That email address doesn't look right." }, { status: 400 });
  }

  /* ── Where ────────────────────────────────────────────────────────────── */

  const raw = (body.address ?? {}) as Record<string, unknown>;
  const line1 = typeof raw.line1 === "string" ? raw.line1.trim() : "";
  const city = typeof raw.city === "string" ? raw.city.trim() : "";
  const state = typeof raw.state === "string" ? raw.state.trim() : "";
  const pincode = typeof raw.pincode === "string" ? raw.pincode.replace(/\D/g, "") : "";

  if (!line1 || line1.length < 6) {
    return NextResponse.json({ error: "We need a full street address." }, { status: 400 });
  }
  if (!city) {
    return NextResponse.json({ error: "Which city?" }, { status: 400 });
  }
  if (!state) {
    return NextResponse.json({ error: "Which state?" }, { status: 400 });
  }
  if (!PINCODE.test(pincode)) {
    return NextResponse.json({ error: "That PIN code doesn't look right." }, { status: 400 });
  }

  const address: Address = {
    line1: line1.slice(0, 200),
    line2: typeof raw.line2 === "string" ? raw.line2.trim().slice(0, 200) || undefined : undefined,
    city: city.slice(0, 80),
    state: state.slice(0, 80),
    pincode,
  };

  /* ── What ─────────────────────────────────────────────────────────────── */

  const lines = parseLines(body.lines);
  if (!lines) {
    return NextResponse.json({ error: "Your bag isn't valid. Please rebuild it." }, { status: 400 });
  }

  const paymentMode: PaymentMode = body.paymentMode === "cod" ? "cod" : "prepaid";

  const priced = priceCart(lines, paymentMode);
  if (!priced.ok) {
    return NextResponse.json({ error: priced.error }, { status: 400 });
  }

  /* ── The order row ────────────────────────────────────────────────────── */

  let order;
  try {
    order = await createOrder({
      customer: { name: name.slice(0, 80), phone, email: email || undefined },
      address,
      lines: priced.priced.lines,
      subtotal: priced.priced.subtotal,
      shipping: priced.priced.shipping,
      discount: priced.priced.discount,
      total: priced.priced.total,
      paymentMode,
      amountDueNow: priced.priced.amountDueNow,
      amountOnDelivery: priced.priced.amountOnDelivery,
      paymentStatus: "pending",
      status: "awaiting_payment",
      source: typeof body.source === "string" ? body.source.slice(0, 60) : undefined,
      note: typeof body.note === "string" ? body.note.slice(0, 400) : undefined,
    });
  } catch (error) {
    console.error("[checkout] could not save order", error);
    return NextResponse.json(
      { error: "We couldn't start this order. Please try again." },
      { status: 500 },
    );
  }

  /* ── Stock ────────────────────────────────────────────────────────────── */

  const reservation = await reserveStock(order.id, lines);

  if (!reservation.ok) {
    await updateOrder(order.id, { status: "cancelled", paymentStatus: "failed" });
    await releaseStock(order.id);

    const parsed = parseVariantId(reservation.variantId);
    const product = parsed ? getProduct(parsed.slug) : undefined;

    return NextResponse.json(
      {
        error:
          product && parsed
            ? `${product.name} in ${parsed.size} just sold out. Remove it and the rest of your bag is still yours.`
            : "One of these pieces just sold out. Please refresh your bag.",
        soldOut: reservation.variantId,
      },
      { status: 409 },
    );
  }

  /* ── Payment ──────────────────────────────────────────────────────────── */

  /**
   * No gateway configured — likely on day one, with KYC still pending.
   *
   * The order is real and the stock is genuinely held. The confirmation page
   * tells the customer to complete payment over WhatsApp, and the founder marks
   * it paid in the admin board. Nothing about the launch has to wait for
   * Razorpay to approve an account.
   */
  if (!isLive()) {
    return NextResponse.json({
      orderId: order.id,
      token: order.token,
      total: order.total,
      amountDueNow: order.amountDueNow,
      payment: "unconfigured",
      holdExpiresAt: reservation.expiresAt,
    });
  }

  try {
    const rzp = await createRazorpayOrder({
      orderId: order.id,
      token: order.token,
      amountRupees: order.amountDueNow,
      orderTotal: order.total,
      paymentMode,
      phone,
    });

    // Stored before the browser opens the sheet, so the webhook can find this
    // row by Razorpay's id no matter how the customer's session ends.
    await updateOrder(order.id, { razorpayOrderId: rzp.id });

    return NextResponse.json({
      orderId: order.id,
      token: order.token,
      total: order.total,
      amountDueNow: order.amountDueNow,
      amountOnDelivery: order.amountOnDelivery,
      payment: "razorpay",
      razorpayOrderId: rzp.id,
      amount: rzp.amount,
      keyId: publicKeyId(),
      holdExpiresAt: reservation.expiresAt,
    });
  } catch (error) {
    console.error("[checkout] razorpay order failed", error);

    // Hand the stock straight back rather than letting it sit held for fifteen
    // minutes over a gateway blip.
    await releaseStock(order.id);
    await updateOrder(order.id, { status: "cancelled", paymentStatus: "failed" });

    return NextResponse.json(
      { error: "Our payment provider didn't respond. Please try again in a moment." },
      { status: 502 },
    );
  }
}
