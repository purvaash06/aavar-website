import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { drop } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Checkout",
  // A checkout page in the index is a support ticket waiting to happen.
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="shell pb-24 pt-28 md:pt-36">
      <header className="mb-12">
        <p className="label text-noor">
          {drop.code} — {drop.name}
        </p>
        <h1 className="display-sm mt-4">Checkout</h1>
      </header>

      <CheckoutForm />
    </div>
  );
}
