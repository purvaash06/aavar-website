import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getOrder, updateOrder } from "@/lib/orders-store";
import { commitStock, releaseStock } from "@/lib/stock-store";
import { sendOrderConfirmation } from "@/lib/email";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED: OrderStatus[] = [
  "confirmed",
  "in_production",
  "dispatched",
  "delivered",
  "cancelled",
  "rto",
];

export async function PATCH(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  let body: { orderId?: unknown; status?: unknown; markPaid?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const order = orderId ? await getOrder(orderId) : null;

  if (!order) return NextResponse.json({ error: "Unknown order." }, { status: 404 });

  /**
   * Manual payment confirmation.
   *
   * The path that matters on day one, when Razorpay KYC is still pending and
   * money is arriving over UPI by hand. It goes through the same commitStock()
   * the webhook uses, so a manually confirmed order decrements real inventory
   * and cannot oversell.
   */
  if (body.markPaid === true) {
    if (order.paymentStatus === "paid") {
      return NextResponse.json({ ok: true, already: true });
    }

    let committed;
    try {
      committed = await commitStock(order.id);
    } catch {
      return NextResponse.json({ error: "Could not allocate stock." }, { status: 500 });
    }

    if (committed === "oversold") {
      return NextResponse.json(
        { error: "Those units are gone — the hold expired and they were resold." },
        { status: 409 },
      );
    }

    const updated = await updateOrder(order.id, {
      paymentStatus: "paid",
      status: "confirmed",
    });

    if (updated) await sendOrderConfirmation(updated);

    return NextResponse.json({ ok: true, committed });
  }

  const status = body.status as OrderStatus;
  if (!ALLOWED.includes(status)) {
    return NextResponse.json({ error: "Unknown status." }, { status: 400 });
  }

  // Cancelling an unpaid order hands its held units straight back.
  if (status === "cancelled" && order.paymentStatus !== "paid") {
    await releaseStock(order.id);
  }

  const updated = await updateOrder(order.id, { status });
  return NextResponse.json({ ok: true, status: updated?.status });
}
