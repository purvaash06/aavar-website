import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOrder } from "@/lib/orders-store";
import { OrderTracker } from "@/components/shop/OrderTracker";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

/**
 * Order confirmation and tracker.
 *
 * Rendered on the server from the order id, then handed to a client component
 * that polls — because the customer usually lands here a second or two before
 * Razorpay's webhook does, and "we're confirming your payment" turning into
 * "confirmed" without a refresh is the difference between a confident first
 * purchase and a WhatsApp message asking whether the money went through.
 */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  return (
    <div className="shell pb-24 pt-28 md:pt-36">
      <OrderTracker
        orderId={order.id}
        initial={{
          token: order.token,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMode: order.paymentMode,
          total: order.total,
          amountDueNow: order.amountDueNow,
          amountOnDelivery: order.amountOnDelivery,
          lines: order.lines,
          customerName: order.customer.name,
          address: order.address,
        }}
      />
    </div>
  );
}
