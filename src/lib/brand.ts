/**
 * Every piece of brand copy and business configuration that a human might want
 * to change without reading TypeScript.
 *
 * The launch plan has a lot of numbers in it — 10 designs, 24 units each, a
 * ₹1,499 average selling price, a 20–35 order target. Those numbers appear on
 * the storefront, in the admin board, in the emails, and in the structured
 * data. They live here once.
 */

export const brand = {
  name: "AAVAR",

  /**
   * The launch plan PDF says "The Art of Becoming."; the brand board says
   * "BECOMING SOMETHING." Only one should survive. Change it here and it
   * changes in the header, the lockup, the OG image, and the <title>.
   */
  tagline: "BECOMING SOMETHING.",

  meaning: "AAVAR — becoming something. The journey. The transformation. The version you're meant to become.",

  essence:
    "Dark mythology made wearable. Inspired by Maya. Karma. Time. This is not just clothing. This is identity in evolution.",

  /** The next brand in the house, per the board. Referenced, not yet built. */
  successor: {
    name: "NOORVANSH",
    meaning: "Lineage of light. The legacy that carries forward. The light that remains.",
  },

  /* ── Contact. Razorpay's KYC review checks these resolve to a real business ── */
  email: "hello@aavar.in",
  /** Digits only, country code first — used to build wa.me links. */
  whatsapp: "919000000000",
  whatsappDisplay: "+91 90000 00000",
  instagram: "aavar.official",
  youtube: "@aavar",

  /**
   * Registered business details. These are placeholders and MUST be replaced
   * before the payment gateway goes live — the policy pages render them
   * verbatim and Razorpay rejects applications whose site shows dummy details.
   */
  legalName: "[Registered Business Name]",
  address: "[Street], [City], [State] [PIN], India",
  gstin: "[GSTIN]",

  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://aavar.in",
} as const;

/** The five stages of the journey, from the brand board. The spine of /story. */
export const journey = [
  {
    id: "maya",
    index: "01",
    title: "MAYA",
    line: "You are lost in illusion.",
    body: "The veil. The world as it presents itself — borrowed taste, inherited wants, a self assembled from other people's expectations. This is where everyone begins, and most people stay.",
  },
  {
    id: "awareness",
    index: "02",
    title: "AWARENESS",
    line: "You question. You wake up.",
    body: "The first crack in the veil. You notice the shape of the thing you were handed and recognise that you did not choose it. Nothing has changed yet. Everything is about to.",
  },
  {
    id: "karma",
    index: "03",
    title: "KARMA",
    line: "You face your actions. You burn. You build.",
    body: "The reckoning. Every choice already made, standing in front of you asking to be owned. This is the stage nobody photographs. It is also the only one that does any work.",
  },
  {
    id: "becoming",
    index: "04",
    title: "BECOMING",
    line: "You transform into who you're meant to be.",
    body: "Not arrival — motion. The self that was underneath the whole time, finally load-bearing. AAVAR is named for this stage because it is the one you can choose to enter today.",
  },
  {
    id: "legacy",
    index: "05",
    title: "LEGACY",
    line: "The light within becomes your lineage.",
    body: "What remains when you are no longer in the room. The light passed forward rather than held. This is NOORVANSH — the lineage of light — and it is where this house is going.",
  },
] as const;

/* ── The drop ─────────────────────────────────────────────────────────────── */

export const drop = {
  code: "DROP 001",
  name: "ORIGIN",
  /** Why this collection is called ORIGIN — used on the drop page and in the founder film. */
  premise:
    "The first collection is called ORIGIN because it is the artefact of stage one. Not the version you are becoming. The one you are leaving.",
  /** Per the launch plan: 10 designs × 24 units. Derived from the catalogue, asserted here. */
  designs: 10,
  unitsPerDesign: 24,
} as const;

/* ── Commerce ─────────────────────────────────────────────────────────────── */

export const commerce = {
  currency: "INR",

  /** Free shipping at or above this order subtotal, in whole rupees. */
  freeShippingAbove: 1499,
  shippingFee: 79,

  /**
   * Cash on delivery.
   *
   * COD is 40–60% of Indian apparel orders, so refusing it would cost real
   * conversion on a 240-unit test. But COD also carries a 20–30% return-to-
   * origin rate, and an RTO on a private-label order costs the forward leg, the
   * return leg, and the unit — which is most of the margin on a ₹1,499 tee.
   *
   * The advance is the compromise: a small prepaid amount, collected through
   * the same Razorpay flow, that filters out fake and impulse-regret orders
   * without asking the customer to trust a three-day-old brand with the full
   * ticket. It is deducted from the amount the courier collects.
   */
  cod: {
    enabled: true,
    advance: 199,
    /** Charged on top of the order, in addition to shipping. */
    handlingFee: 0,
    /** COD is not worth the RTO exposure above this order value. */
    maxOrderValue: 6000,
  },

  /**
   * How long a size is held for someone in checkout before it returns to the
   * pool. Long enough to finish a UPI payment including a bank redirect and a
   * retry; short enough that an abandoned cart does not lock the last M for
   * an hour during the launch window.
   */
  holdMinutes: 15,

  /** Dispatch promise shown on the PDP and in the confirmation email. */
  dispatchDays: "3–5 working days",
  deliveryDays: "5–9 working days",
  returnWindowDays: 7,
} as const;

/** Targets from the launch plan, shown on the admin dashboard. */
export const targets = {
  orders: { min: 20, max: 35 },
  averageSellingPrice: 1499,
} as const;

export const waLink = (message?: string) =>
  `https://wa.me/${brand.whatsapp}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
