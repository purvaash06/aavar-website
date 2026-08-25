"use client";

/**
 * Funnel events.
 *
 * One function per point the funnel actually turns, firing to both Meta and
 * GA4 in the shape each expects. Every call is a no-op when the corresponding
 * script isn't loaded, so nothing here needs guarding at the call site.
 *
 * The launch plan's secondary KPIs are add-to-cart rate, conversion rate, CAC
 * and AOV. Those are only measurable if AddToCart and Purchase carry values,
 * so every event below sends `value` and `currency` — a Purchase event without
 * a value teaches Meta's optimiser nothing.
 */

type Fbq = (...args: unknown[]) => void;
type Gtag = (...args: unknown[]) => void;

const fbq = (): Fbq | null =>
  typeof window !== "undefined" && "fbq" in window
    ? (window as unknown as { fbq: Fbq }).fbq
    : null;

const gtag = (): Gtag | null =>
  typeof window !== "undefined" && "gtag" in window
    ? (window as unknown as { gtag: Gtag }).gtag
    : null;

export type TrackedItem = {
  slug: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
};

const ga4Items = (items: readonly TrackedItem[]) =>
  items.map((i) => ({
    item_id: i.slug,
    item_name: i.name,
    item_variant: i.size,
    price: i.price,
    quantity: i.quantity,
  }));

export function trackViewItem(item: TrackedItem) {
  fbq()?.("track", "ViewContent", {
    content_ids: [item.slug],
    content_name: item.name,
    content_type: "product",
    value: item.price,
    currency: "INR",
  });
  gtag()?.("event", "view_item", {
    currency: "INR",
    value: item.price,
    items: ga4Items([item]),
  });
}

export function trackAddToCart(item: TrackedItem) {
  const value = item.price * item.quantity;
  fbq()?.("track", "AddToCart", {
    content_ids: [item.slug],
    content_name: item.name,
    content_type: "product",
    value,
    currency: "INR",
  });
  gtag()?.("event", "add_to_cart", { currency: "INR", value, items: ga4Items([item]) });
}

export function trackBeginCheckout(items: readonly TrackedItem[], value: number) {
  fbq()?.("track", "InitiateCheckout", {
    content_ids: items.map((i) => i.slug),
    content_type: "product",
    num_items: items.reduce((n, i) => n + i.quantity, 0),
    value,
    currency: "INR",
  });
  gtag()?.("event", "begin_checkout", { currency: "INR", value, items: ga4Items(items) });
}

/**
 * Fired from the confirmation page once, keyed on the order token in
 * sessionStorage — a refresh of the thank-you page must not double-count
 * revenue, which would quietly corrupt the ROAS the whole Day 3 push is
 * judged on.
 */
export function trackPurchase(input: {
  token: string;
  value: number;
  items: readonly TrackedItem[];
  paymentMode: string;
}) {
  const seenKey = `aavar.purchase.${input.token}`;
  try {
    if (sessionStorage.getItem(seenKey)) return;
    sessionStorage.setItem(seenKey, "1");
  } catch {
    /* Private mode. Better to risk a double count than to lose the event. */
  }

  fbq()?.("track", "Purchase", {
    content_ids: input.items.map((i) => i.slug),
    content_type: "product",
    num_items: input.items.reduce((n, i) => n + i.quantity, 0),
    value: input.value,
    currency: "INR",
  });

  gtag()?.("event", "purchase", {
    transaction_id: input.token,
    currency: "INR",
    value: input.value,
    payment_type: input.paymentMode,
    items: ga4Items(input.items),
  });
}

export function trackWaitlist(source: string) {
  fbq()?.("track", "Lead", { content_name: "early_access", source });
  gtag()?.("event", "generate_lead", { method: source });
}
