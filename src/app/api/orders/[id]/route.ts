import { NextResponse } from "next/server";
import { getOrder } from "@/lib/orders-store";

export const dynamic = "force-dynamic";

/**
 * One order, for the tracker.
 *
 * The id is a v4 uuid, which is the only credential — it is unguessable and it
 * arrives by email, so treating it as a capability is reasonable for a store
 * with no accounts. The response is therefore trimmed to what the customer
 * already knows: no internal stock state, no Razorpay payment id.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);

  if (!order) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json(
    {
      token: order.token,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMode: order.paymentMode,
      total: order.total,
      amountDueNow: order.amountDueNow,
      amountOnDelivery: order.amountOnDelivery,
      lines: order.lines,
      placedAt: order.placedAt,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
