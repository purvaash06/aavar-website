import { brand, commerce } from "@/lib/brand";
import { inr } from "@/lib/currency";

/**
 * Policy pages.
 *
 * These are not filler. Razorpay's merchant review checks that a live site has
 * reachable shipping, refund/cancellation, privacy, terms and contact pages
 * with real business details, and applications get held up for exactly this.
 * They are also the pages a first-time customer opens before trusting a
 * three-day-old brand with ₹1,499.
 *
 * Every number is pulled from `commerce` so the policy and the storefront can
 * never contradict each other.
 *
 * NOT LEGAL ADVICE. Have these reviewed before you take real money, and replace
 * the placeholder business details in brand.ts.
 */

export type Policy = {
  slug: string;
  title: string;
  summary: string;
  sections: { heading: string; body: string[] }[];
};

export const policies: readonly Policy[] = [
  {
    slug: "shipping",
    title: "Shipping",
    summary: `Dispatched in ${commerce.dispatchDays}, delivered in ${commerce.deliveryDays}, free over ${inr(commerce.freeShippingAbove)}.`,
    sections: [
      {
        heading: "Dispatch",
        body: [
          `Orders are dispatched within ${commerce.dispatchDays} of payment confirmation. DROP 001 pieces are made to a fixed allocation, so dispatch begins once your size is picked and quality-checked.`,
          "You'll get a tracking link by email and WhatsApp the moment your parcel leaves us.",
        ],
      },
      {
        heading: "Delivery time",
        body: [
          `Typical delivery is ${commerce.deliveryDays} after dispatch, across India. Metro addresses are usually at the faster end of that range; remote PIN codes can take longer.`,
          "Delays caused by the courier, weather, strikes or regional restrictions are outside our control, though we'll chase them on your behalf.",
        ],
      },
      {
        heading: "Charges",
        body: [
          `Shipping is ${inr(commerce.shippingFee)} on orders below ${inr(commerce.freeShippingAbove)}, and free at or above it.`,
          "We ship within India only at present. All prices include applicable taxes.",
        ],
      },
      {
        heading: "Cash on delivery",
        body: [
          `COD is available on orders up to ${inr(commerce.cod.maxOrderValue)}. A ${inr(commerce.cod.advance)} advance is collected online to confirm the order, and is deducted from the amount the courier collects — it is not an extra charge.`,
          "If a COD parcel is refused or undelivered after three attempts, it returns to us and the advance is not refunded, as it covers the shipping already spent.",
        ],
      },
      {
        heading: "Wrong or incomplete addresses",
        body: [
          "Please check your address and PIN code before paying. If a parcel returns to us because the address was wrong or nobody was reachable, we'll re-ship once you cover the return and re-dispatch cost.",
        ],
      },
    ],
  },

  {
    slug: "returns",
    title: "Returns & exchange",
    summary: `${commerce.returnWindowDays}-day size exchange. Limited-run pieces, so exchange rather than refund wherever possible.`,
    sections: [
      {
        heading: "Size exchange",
        body: [
          `You can request a size exchange within ${commerce.returnWindowDays} days of delivery, provided the piece is unworn and unwashed with its hangtag and neck label intact.`,
          "Exchanges depend on the replacement size still being available. DROP 001 is a fixed allocation — if your size is gone, we'll offer a refund instead.",
          "The first exchange on an order is free. We arrange the pickup.",
        ],
      },
      {
        heading: "Damaged, defective or wrong item",
        body: [
          "If something arrives damaged, defective, or isn't what you ordered, message us on WhatsApp within 48 hours of delivery with photographs and your order number.",
          "We'll replace it or refund it in full, including shipping. You won't pay for our mistake.",
        ],
      },
      {
        heading: "Refunds",
        body: [
          "Approved refunds are processed to the original payment method within 5–7 working days of us receiving the piece back. Bank posting times vary.",
          `For COD orders, the ${inr(commerce.cod.advance)} advance is refunded along with any amount collected on delivery, unless the parcel was refused or undelivered.`,
        ],
      },
      {
        heading: "Cancellation",
        body: [
          "You can cancel any order before it is dispatched — message us with your order number and we'll refund in full and return the pieces to the drop.",
          "Once dispatched, an order can't be cancelled, but the exchange terms above still apply.",
        ],
      },
      {
        heading: "What we can't accept",
        body: [
          "Worn, washed, altered or damaged pieces; anything without its hangtag; and anything returned after the exchange window.",
          "Garment-dyed and acid-washed pieces vary slightly by unit. That variation is the process, not a defect, and isn't grounds for return.",
        ],
      },
    ],
  },

  {
    slug: "privacy",
    title: "Privacy",
    summary: "What we collect, why, and who sees it. We don't sell your data.",
    sections: [
      {
        heading: "What we collect",
        body: [
          "When you order: your name, mobile number, email if you give one, and delivery address. When you join the waitlist: whichever contact detail you give, and optionally your name and size.",
          "We also collect standard analytics about how the site is used — pages viewed, device type, roughly where the visit came from.",
        ],
      },
      {
        heading: "Why",
        body: [
          "To take payment, fulfil and deliver your order, handle exchanges, and let you know about a drop if you asked us to. That's it.",
          "Size data from the waitlist is used in aggregate to decide how many of each size to cut for the next drop.",
        ],
      },
      {
        heading: "Who else sees it",
        body: [
          "Our payment gateway (Razorpay) handles the payment itself — we never see or store your card, UPI or banking details. Our courier partners get your name, address and phone so they can deliver. Our email provider sends your confirmation.",
          "Analytics providers (Meta and Google) receive anonymised usage events, which may be used to measure and target advertising. You can opt out through your browser or their own settings.",
          "We don't sell your details to anyone, and we don't share your list with other brands.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "Order records are kept as long as tax and accounting rules require. Waitlist entries are kept until you ask us to remove them.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          `Email ${brand.email} or message us on WhatsApp to see, correct or delete what we hold about you. We'll act within 30 days.`,
        ],
      },
    ],
  },

  {
    slug: "terms",
    title: "Terms",
    summary: "The terms you accept when you buy from this site.",
    sections: [
      {
        heading: "Who you're buying from",
        body: [
          `This site is operated by ${brand.legalName}, ${brand.address}. Contact: ${brand.email}, ${brand.whatsappDisplay}.`,
        ],
      },
      {
        heading: "Orders and availability",
        body: [
          "Every design in a drop is made to a fixed allocation. Placing an item in your bag doesn't reserve it; your size is held only for the few minutes between starting checkout and completing payment.",
          "We may cancel and fully refund an order if a piece turns out to be unavailable, if payment can't be verified, or if we believe an order is fraudulent or intended for resale in bulk.",
        ],
      },
      {
        heading: "Pricing",
        body: [
          "Prices are in Indian rupees and include applicable taxes. Errors happen: if a piece is listed at a clearly incorrect price, we'll contact you and either honour it, cancel and refund, or offer the correct price.",
        ],
      },
      {
        heading: "Product presentation",
        body: [
          "We photograph and describe pieces as accurately as we can. Colour reproduces differently on different screens, and washed or dyed garments vary between units.",
        ],
      },
      {
        heading: "Intellectual property",
        body: [
          "The AAVAR name, mark, wordmark, artwork, graphics and copy on this site belong to us. Please don't reproduce them, and please don't manufacture from them.",
        ],
      },
      {
        heading: "Liability",
        body: [
          "Our liability for any order is limited to the amount you paid for it. Nothing here removes rights you have under Indian consumer law.",
        ],
      },
      {
        heading: "Governing law",
        body: [
          "These terms are governed by the laws of India, and disputes fall to the courts with jurisdiction over our registered address.",
        ],
      },
    ],
  },
] as const;

export const getPolicy = (slug: string) => policies.find((p) => p.slug === slug);
