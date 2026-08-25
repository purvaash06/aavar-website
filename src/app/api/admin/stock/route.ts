import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { setAllocation, seedVariants } from "@/lib/stock-store";
import { parseVariantId } from "@/lib/types";
import { getProduct } from "@/data/catalogue";

export const dynamic = "force-dynamic";

/** Change one variant's allocation. */
export async function PATCH(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  let body: { variantId?: unknown; allocated?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const id = typeof body.variantId === "string" ? body.variantId : "";
  const parsed = parseVariantId(id);

  if (!parsed || !getProduct(parsed.slug)) {
    return NextResponse.json({ error: "Unknown variant." }, { status: 400 });
  }

  const allocated = Math.floor(Number(body.allocated));
  if (!Number.isFinite(allocated) || allocated < 0 || allocated > 10_000) {
    return NextResponse.json({ error: "That allocation isn't valid." }, { status: 400 });
  }

  const result = await setAllocation(id, allocated);

  if (result === -1) {
    return NextResponse.json(
      { error: "Couldn't update — is the database configured and seeded?" },
      { status: 500 },
    );
  }

  // The database refuses to drop an allocation below what has already sold and
  // returns the sold count instead, so the caller learns why nothing moved.
  if (result !== allocated) {
    return NextResponse.json(
      { error: `Can't go below ${result} — that many are already sold.`, allocated: result },
      { status: 409 },
    );
  }

  return NextResponse.json({ ok: true, allocated: result });
}

/**
 * Create the variant rows from the catalogue. Run once after applying the
 * schema, and again after any catalogue change. Idempotent: existing rows keep
 * their `sold` and only the ceiling is refreshed.
 */
export async function POST() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  }

  const result = await seedVariants();

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json({ ok: true, ...result });
}
