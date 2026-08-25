import { NextResponse } from "next/server";
import { getOrder, updateOrder } from "@/lib/orders-store";
import { releaseStock } from "@/lib/stock-store";

export const dynamic = "force-dynamic";

/**
 * The customer closed the payment sheet without paying.
 *
 * Called from the checkout page's `ondismiss` handler, and worth having even
 * though holds expire on their own: on a 24-unit run, fifteen minutes of a
 * phantom-held last size during the launch push is a real lost sale, and the
 * person who dismissed the sheet is usually not coming back within that window.
 *
 * Guarded rather than trusted. The order id is a uuid so this is not
 * enumerable, but a paid order is never released no matter who asks — that
 * check lives in release_stock, and the status check here is the second lock.
 */
export async function POST(request: Request) {
  let body: { orderId?: unknown };
  try {
    body = (await request.json()) as { orderId?: unknown };
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!orderId) return NextResponse.json({ error: "Missing order." }, { status: 400 });

  const order = await getOrder(orderId);
  if (!order) return NextResponse.json({ ok: true });

  // Already paid, or already being processed. Do nothing at all.
  if (order.paymentStatus === "paid" || order.status !== "awaiting_payment") {
    return NextResponse.json({ ok: true, kept: true });
  }

  await releaseStock(order.id);
  await updateOrder(order.id, { status: "cancelled" });

  return NextResponse.json({ ok: true, released: true });
}
