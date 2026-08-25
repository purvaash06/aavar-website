import "server-only";
import crypto from "node:crypto";
import { toPaise } from "@/lib/currency";

/**
 * Razorpay, over plain fetch.
 *
 * The official `razorpay` npm package is a thin wrapper over the same REST
 * endpoints and drags a request stack into a serverless bundle for the two
 * calls this site makes. Fetch is smaller, has no cold-start cost, and means
 * the signature verification below is the only cryptography we own.
 *
 * `isLive()` gates the whole payment path. With no keys configured — a fresh
 * clone, or the KYC still pending, which for a three-day-old brand is the
 * likely state on day one — checkout still creates real orders and reserves
 * real stock, and simply marks them unpaid. The founder can then collect over
 * UPI manually and mark them paid in the admin board. Nothing about the drop
 * has to wait for the gateway.
 */

/** Overridable so the payment path can be exercised against a local stub. */
const API = process.env.RAZORPAY_API_BASE ?? "https://api.razorpay.com/v1";

export const isLive = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const publicKeyId = () =>
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? process.env.RAZORPAY_KEY_ID ?? "";

function authHeader() {
  const id = process.env.RAZORPAY_KEY_ID ?? "";
  const secret = process.env.RAZORPAY_KEY_SECRET ?? "";
  return `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`;
}

export type RazorpayOrder = { id: string; amount: number; currency: string };

/**
 * Create a Razorpay order for an amount we computed ourselves.
 *
 * Note `amountRupees` is the amount due *now*, which for a COD order is the
 * advance and not the order total. The notes carry both so a payment can be
 * reconciled against the right expectation from the Razorpay dashboard alone.
 */
export async function createRazorpayOrder(input: {
  orderId: string;
  token: string;
  amountRupees: number;
  orderTotal: number;
  paymentMode: "prepaid" | "cod";
  phone: string;
}): Promise<RazorpayOrder> {
  const response = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: authHeader() },
    body: JSON.stringify({
      amount: toPaise(input.amountRupees),
      currency: "INR",
      receipt: input.orderId,
      notes: {
        orderId: input.orderId,
        token: input.token,
        phone: input.phone,
        mode: input.paymentMode,
        orderTotal: String(input.orderTotal),
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Razorpay rejected the order: ${response.status} ${body}`);
  }

  return (await response.json()) as RazorpayOrder;
}

/**
 * Verify a webhook payload.
 *
 * HMAC-SHA256 of the *raw* body against the webhook secret. The raw text
 * matters — re-serialising the parsed JSON changes key order and whitespace,
 * and the signature stops matching for reasons that look like a Razorpay bug
 * for a whole afternoon.
 *
 * `timingSafeEqual` throws on a length mismatch, so lengths are compared first.
 * Short-circuiting there leaks nothing useful: the digest length is fixed and
 * public.
 */
export function verifyWebhook(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

/**
 * Verify the handler response the browser hands back after the sheet closes.
 *
 * This is *not* what confirms a payment — the webhook is. It only decides
 * whether the customer is sent to a confirmed tracker or a "we're checking"
 * one, so a forged signature here buys an attacker a nicer waiting room and
 * nothing else. Stock is only committed by the webhook.
 */
export function verifyCheckoutSignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(input.signature, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
