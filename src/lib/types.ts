/** Shared shapes. Money is always whole rupees; time is always epoch ms. */

export type Size = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export const SIZES: readonly Size[] = ["XS", "S", "M", "L", "XL", "XXL"];

export type Category = "tee" | "oversized" | "hoodie" | "shirt" | "cargo" | "jacket";

/** One design in DROP 001. */
export type Product = {
  slug: string;
  /** Human SKU root, e.g. "AV-O1-MAYA". Per-size SKUs append the size. */
  sku: string;
  name: string;
  /** Which stage of the journey this piece belongs to. Drives the drop narrative. */
  stage: "maya" | "awareness" | "karma" | "becoming" | "legacy";
  category: Category;
  /** Short line under the name in the grid. */
  tagline: string;
  /** The piece's own story. Two or three sentences, sentence case. */
  story: string;
  price: number;
  /** Struck-through reference price. Omit rather than inventing a fake discount. */
  compareAt?: number;
  colourway: string;
  /** Hex used to generate the placeholder art. Replace with photography. */
  swatch: string;
  fabric: string;
  fit: string;
  details: readonly string[];
  care: readonly string[];
  /**
   * Units allocated per size. Must total exactly drop.unitsPerDesign — asserted
   * at module load in catalogue.ts, because a silent mismatch here would make
   * the "24 per design" promise on the storefront a lie.
   */
  allocation: Readonly<Partial<Record<Size, number>>>;
};

/** A specific buyable thing: a design in a size. */
export type VariantId = `${string}:${Size}`;

export const variantId = (slug: string, size: Size): VariantId => `${slug}:${size}`;

export const parseVariantId = (id: string): { slug: string; size: Size } | null => {
  const at = id.lastIndexOf(":");
  if (at < 1) return null;
  const size = id.slice(at + 1) as Size;
  if (!SIZES.includes(size)) return null;
  return { slug: id.slice(0, at), size };
};

/** Live availability for one variant. */
export type VariantStock = {
  id: VariantId;
  slug: string;
  size: Size;
  allocated: number;
  /** Paid for. Never decreases except by an explicit admin correction. */
  sold: number;
  /** Currently held by someone in checkout. */
  held: number;
  /** allocated - sold - held. What a new customer can actually buy. */
  available: number;
};

export type CartLine = {
  slug: string;
  size: Size;
  quantity: number;
};

/** A cart line after the server has re-priced it. */
export type PricedLine = CartLine & {
  name: string;
  sku: string;
  unitPrice: number;
  lineTotal: number;
};

export type PaymentMode = "prepaid" | "cod";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type OrderStatus =
  | "awaiting_payment"
  | "confirmed"
  | "in_production"
  | "dispatched"
  | "delivered"
  | "cancelled"
  | "rto";

export type Address = {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
};

export type Order = {
  id: string;
  /** The short number the customer and the founder both quote: "AV-1042". */
  token: string;
  customer: { name: string; phone: string; email?: string };
  address: Address;
  lines: readonly PricedLine[];

  subtotal: number;
  shipping: number;
  discount: number;
  total: number;

  paymentMode: PaymentMode;
  /** Collected through Razorpay now: the full total, or the COD advance. */
  amountDueNow: number;
  /** Collected by the courier. Zero for prepaid. */
  amountOnDelivery: number;

  paymentStatus: PaymentStatus;
  status: OrderStatus;

  razorpayOrderId?: string;
  razorpayPaymentId?: string;

  /** Where the order came from, for the CAC maths. */
  source?: string;

  note?: string;
  placedAt: number;
  updatedAt: number;
};

export type WaitlistEntry = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  /** Which size they said they wear — genuinely useful for DROP 002 sizing. */
  size?: Size;
  source?: string;
  createdAt: number;
};
