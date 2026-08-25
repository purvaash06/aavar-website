import { getProduct } from "@/data/catalogue";
import { commerce } from "@/lib/brand";
import { SIZES, type CartLine, type PaymentMode, type PricedLine, type Size } from "@/lib/types";

/**
 * Server-side re-pricing.
 *
 * The client sends slugs, sizes and quantities and nothing else. Prices are
 * looked up here, from the catalogue, every time. Anything the browser says
 * about money is discarded — not because the cart is untrustworthy in a
 * hand-wringing sense, but because a price is a fact the server owns and a
 * checkout that trusts a posted total is one curl away from a ₹1 order.
 */

export type Priced = {
  lines: PricedLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  /** Collected through Razorpay now. */
  amountDueNow: number;
  /** Collected by the courier on delivery. Zero for prepaid. */
  amountOnDelivery: number;
  units: number;
};

export type PriceResult = { ok: true; priced: Priced } | { ok: false; error: string };

/** Nobody needs eleven of a twenty-four-unit design, and a typo shouldn't hold the drop. */
const MAX_PER_LINE = 4;
const MAX_UNITS = 8;

/** Narrow whatever arrived over the wire into real cart lines. */
export function parseLines(input: unknown): CartLine[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 20) return null;

  const out: CartLine[] = [];

  for (const raw of input) {
    if (typeof raw !== "object" || raw === null) return null;
    const { slug, size, quantity } = raw as Record<string, unknown>;

    if (typeof slug !== "string" || !getProduct(slug)) return null;
    if (typeof size !== "string" || !SIZES.includes(size as Size)) return null;

    const qty = Math.floor(Number(quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_PER_LINE) return null;

    out.push({ slug, size: size as Size, quantity: qty });
  }

  // Merge duplicates rather than rejecting — two tabs, or a double-add, is a
  // customer mistake and not worth an error page.
  const merged = new Map<string, CartLine>();
  for (const line of out) {
    const key = `${line.slug}:${line.size}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + line.quantity, MAX_PER_LINE);
    } else {
      merged.set(key, { ...line });
    }
  }

  return [...merged.values()];
}

export function priceCart(lines: readonly CartLine[], paymentMode: PaymentMode): PriceResult {
  if (lines.length === 0) return { ok: false, error: "Your bag is empty." };

  const priced: PricedLine[] = [];
  let subtotal = 0;
  let units = 0;

  for (const line of lines) {
    const product = getProduct(line.slug);
    if (!product) return { ok: false, error: "One of these pieces is no longer available." };

    // A size the design was never cut in.
    if ((product.allocation[line.size] ?? 0) === 0) {
      return { ok: false, error: `${product.name} isn't made in ${line.size}.` };
    }

    const lineTotal = product.price * line.quantity;

    priced.push({
      slug: product.slug,
      size: line.size,
      quantity: line.quantity,
      name: product.name,
      sku: `${product.sku}-${line.size}`,
      unitPrice: product.price,
      lineTotal,
    });

    subtotal += lineTotal;
    units += line.quantity;
  }

  if (units > MAX_UNITS) {
    return {
      ok: false,
      error: `Orders are limited to ${MAX_UNITS} pieces while DROP 001 is live.`,
    };
  }

  const shipping = subtotal >= commerce.freeShippingAbove ? 0 : commerce.shippingFee;
  const discount = 0;
  const total = subtotal + shipping - discount;

  if (paymentMode === "cod") {
    if (!commerce.cod.enabled) {
      return { ok: false, error: "Cash on delivery isn't available right now." };
    }
    if (total > commerce.cod.maxOrderValue) {
      return {
        ok: false,
        error: `Cash on delivery is available on orders up to ₹${commerce.cod.maxOrderValue.toLocaleString("en-IN")}. Please pay online for this one.`,
      };
    }

    const advance = Math.min(commerce.cod.advance, total);
    return {
      ok: true,
      priced: {
        lines: priced,
        subtotal,
        shipping,
        discount,
        total,
        amountDueNow: advance,
        amountOnDelivery: total - advance,
        units,
      },
    };
  }

  return {
    ok: true,
    priced: {
      lines: priced,
      subtotal,
      shipping,
      discount,
      total,
      amountDueNow: total,
      amountOnDelivery: 0,
      units,
    },
  };
}
