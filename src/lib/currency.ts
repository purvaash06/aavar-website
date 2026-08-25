/**
 * Money.
 *
 * Whole rupees everywhere in this codebase. Paise exist in exactly one place —
 * the Razorpay boundary — and `toPaise` is that place.
 */

/** "₹1,499". Indian digit grouping (1,49,900) is used for lakhs and above. */
export function inr(rupees: number): string {
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

/** Without the symbol, for mono columns that already have a ₹ in the header. */
export function inrPlain(rupees: number): string {
  return Math.round(rupees).toLocaleString("en-IN");
}

/**
 * Razorpay takes the smallest currency unit. Rounding here rather than
 * truncating means a hypothetical half-rupee is charged, not silently
 * discounted — but since every price in the catalogue is an integer, this
 * should never actually round anything.
 */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}
