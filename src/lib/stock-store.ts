import "server-only";
import { db } from "@/lib/supabase";
import { products, allocationOf } from "@/data/catalogue";
import { commerce } from "@/lib/brand";
import { SIZES, variantId, type CartLine, type Size, type VariantStock } from "@/lib/types";

/**
 * Stock.
 *
 * Two implementations behind one interface:
 *
 *   Postgres  — the real one. Every mutation is a single database function
 *               call, because concurrency correctness lives there (see the long
 *               comment in supabase/schema.sql). This module does not do
 *               check-then-act; it asks the database to do it atomically.
 *
 *   In-memory — the fallback when no credentials are configured. Single
 *               process, so a plain object is genuinely atomic under Node's
 *               event loop for the operations below: there is no `await`
 *               between reading availability and writing the hold. That
 *               property is deliberate and fragile, so the reservation path is
 *               written as one synchronous block and marked accordingly.
 *
 * The in-memory store exists so a fresh clone runs. It is not a production
 * path: `isPersistent()` is false, the admin board says so, and every
 * serverless instance would have its own copy.
 */

/* ── In-memory fallback ───────────────────────────────────────────────────── */

type MemHold = { orderId: string; variantId: string; quantity: number; expiresAt: number };

type Mem = {
  sold: Map<string, number>;
  holds: MemHold[];
  committed: Set<string>;
  released: Set<string>;
};

/**
 * Survives hot reload in dev. Without this, editing any file resets the drop
 * and every SOLD OUT badge flips back mid-demo.
 */
const globalRef = globalThis as unknown as { __aavarStock?: Mem };

function mem(): Mem {
  globalRef.__aavarStock ??= {
    sold: new Map(),
    holds: [],
    committed: new Set(),
    released: new Set(),
  };
  return globalRef.__aavarStock;
}

function sweepMem(m: Mem) {
  const now = Date.now();
  if (m.holds.some((h) => h.expiresAt < now)) {
    m.holds = m.holds.filter((h) => h.expiresAt >= now);
  }
}

/* ── Allocation from the catalogue ────────────────────────────────────────── */

/** Every variant the drop was cut in, with its published ceiling. */
export const allVariants: readonly { id: string; slug: string; size: Size; allocated: number }[] =
  products.flatMap((p) =>
    SIZES.filter((s) => (p.allocation[s] ?? 0) > 0).map((size) => ({
      id: variantId(p.slug, size),
      slug: p.slug,
      size,
      allocated: p.allocation[size] ?? 0,
    })),
  );

const allocationById = new Map(allVariants.map((v) => [v.id, v]));

export const dropTotalUnits = products.reduce((n, p) => n + allocationOf(p), 0);

/* ── Reads ────────────────────────────────────────────────────────────────── */

/**
 * Availability for the whole drop.
 *
 * One call, cached per request by the caller where it matters. The storefront
 * renders from this on the server so SOLD OUT is correct at first paint rather
 * than flickering in after hydration.
 */
export async function stockSnapshot(): Promise<Map<string, VariantStock>> {
  const client = db();
  const out = new Map<string, VariantStock>();

  if (!client) {
    const m = mem();
    sweepMem(m);
    for (const v of allVariants) {
      const sold = m.sold.get(v.id) ?? 0;
      const held = m.holds
        .filter((h) => h.variantId === v.id)
        .reduce((n, h) => n + h.quantity, 0);
      out.set(v.id, {
        id: v.id as VariantStock["id"],
        slug: v.slug,
        size: v.size,
        allocated: v.allocated,
        sold,
        held,
        available: Math.max(v.allocated - sold - held, 0),
      });
    }
    return out;
  }

  const { data, error } = await client.rpc("stock_snapshot");

  if (error || !data) {
    // A read failure must not take the storefront down. Fall back to the
    // catalogue's own allocation — the page renders as fully available, which
    // is wrong in the safe direction: the reservation call at checkout is what
    // actually enforces the cap, and it will refuse.
    console.error("[stock] snapshot failed, serving catalogue allocation", error);
    for (const v of allVariants) {
      out.set(v.id, {
        id: v.id as VariantStock["id"],
        slug: v.slug,
        size: v.size,
        allocated: v.allocated,
        sold: 0,
        held: 0,
        available: v.allocated,
      });
    }
    return out;
  }

  for (const row of data as VariantStock[]) {
    // Ignore rows for variants no longer in the catalogue (a design pulled
    // between drops) — they are unbuyable and would break the grid.
    if (!allocationById.has(row.id)) continue;
    out.set(row.id, {
      ...row,
      available: Math.max(row.available, 0),
    });
  }

  // A variant present in the catalogue but missing from the table means the
  // seed has not been run for it. Treat as fully available rather than hiding
  // the product; the seed script is idempotent and the admin board flags it.
  for (const v of allVariants) {
    if (out.has(v.id)) continue;
    out.set(v.id, {
      id: v.id as VariantStock["id"],
      slug: v.slug,
      size: v.size,
      allocated: v.allocated,
      sold: 0,
      held: 0,
      available: v.allocated,
    });
  }

  return out;
}

export type ProductStock = {
  slug: string;
  bySize: Map<Size, VariantStock>;
  allocated: number;
  sold: number;
  available: number;
  soldOut: boolean;
};

/** The same snapshot, grouped the way the product grid and PDP want it. */
export function groupBySlug(snapshot: Map<string, VariantStock>): Map<string, ProductStock> {
  const out = new Map<string, ProductStock>();

  for (const p of products) {
    const bySize = new Map<Size, VariantStock>();
    let allocated = 0;
    let sold = 0;
    let available = 0;

    for (const size of SIZES) {
      const id = variantId(p.slug, size);
      const v = snapshot.get(id);
      if (!v) continue;
      bySize.set(size, v);
      allocated += v.allocated;
      sold += v.sold;
      available += v.available;
    }

    out.set(p.slug, { slug: p.slug, bySize, allocated, sold, available, soldOut: available <= 0 });
  }

  return out;
}

/** Headline numbers for the drop counter. */
export function dropTotals(snapshot: Map<string, VariantStock>) {
  let allocated = 0;
  let sold = 0;
  let available = 0;
  for (const v of snapshot.values()) {
    allocated += v.allocated;
    sold += v.sold;
    available += v.available;
  }
  return { allocated, sold, available, claimedPct: allocated ? sold / allocated : 0 };
}

/* ── Mutations ────────────────────────────────────────────────────────────── */

export type ReserveResult =
  | { ok: true; expiresAt: number }
  | { ok: false; variantId: string; reason: "unavailable" | "unknown" };

/**
 * Hold stock for an order that is about to enter payment.
 *
 * All-or-nothing: a cart of three pieces where the last one is gone reserves
 * nothing, so the customer is told which piece rather than being sold a partial
 * order.
 */
export async function reserveStock(
  orderId: string,
  lines: readonly CartLine[],
): Promise<ReserveResult> {
  const expiresAt = Date.now() + commerce.holdMinutes * 60_000;

  const payload = lines.map((l) => ({
    variant_id: variantId(l.slug, l.size),
    quantity: l.quantity,
  }));

  const client = db();

  if (!client) {
    const m = mem();
    sweepMem(m);

    /* Synchronous from here to the end — see the note at the top of the file.
     * Do not introduce an await inside this block. */
    for (const line of payload) {
      const alloc = allocationById.get(line.variant_id);
      if (!alloc) return { ok: false, variantId: line.variant_id, reason: "unknown" };

      const sold = m.sold.get(line.variant_id) ?? 0;
      const held = m.holds
        .filter((h) => h.variantId === line.variant_id)
        .reduce((n, h) => n + h.quantity, 0);

      if (alloc.allocated - sold - held < line.quantity) {
        return { ok: false, variantId: line.variant_id, reason: "unavailable" };
      }
    }

    for (const line of payload) {
      m.holds.push({
        orderId,
        variantId: line.variant_id,
        quantity: line.quantity,
        expiresAt,
      });
    }
    m.released.delete(orderId);
    return { ok: true, expiresAt };
  }

  const { data, error } = await client.rpc("reserve_stock", {
    p_order_id: orderId,
    p_lines: payload,
    p_expires_at: expiresAt,
  });

  if (error) {
    console.error("[stock] reserve failed", error);
    // Refuse rather than proceeding. Selling a unit we could not reserve is
    // the one failure mode this system exists to prevent.
    return { ok: false, variantId: payload[0]?.variant_id ?? "", reason: "unavailable" };
  }

  // The function returns null on success, or the variant that ran out.
  if (data) {
    return {
      ok: false,
      variantId: String(data),
      reason: allocationById.has(String(data)) ? "unavailable" : "unknown",
    };
  }

  return { ok: true, expiresAt };
}

export type CommitResult = "committed" | "already" | "oversold" | "unknown_order";

/** Payment confirmed. Holds become sales. Safe to call more than once. */
export async function commitStock(orderId: string): Promise<CommitResult> {
  const client = db();

  if (!client) {
    const m = mem();
    if (m.committed.has(orderId)) return "already";

    const held = m.holds.filter((h) => h.orderId === orderId);
    if (held.length === 0) return "unknown_order";

    for (const h of held) {
      m.sold.set(h.variantId, (m.sold.get(h.variantId) ?? 0) + h.quantity);
    }
    m.holds = m.holds.filter((h) => h.orderId !== orderId);
    m.committed.add(orderId);
    return "committed";
  }

  const { data, error } = await client.rpc("commit_stock", { p_order_id: orderId });

  if (error) {
    console.error("[stock] commit failed", orderId, error);
    throw new Error("commit_stock failed");
  }

  return (data as CommitResult) ?? "unknown_order";
}

/** Payment abandoned or failed. Hand the units straight back. */
export async function releaseStock(orderId: string): Promise<void> {
  const client = db();

  if (!client) {
    const m = mem();
    if (m.committed.has(orderId)) return;
    m.holds = m.holds.filter((h) => h.orderId !== orderId);
    m.released.add(orderId);
    return;
  }

  const { error } = await client.rpc("release_stock", { p_order_id: orderId });
  if (error) console.error("[stock] release failed", orderId, error);
}

/**
 * Create the variant rows from the catalogue. Idempotent — existing rows keep
 * their `sold`, and only the allocation is refreshed, so re-running after a
 * catalogue edit adjusts ceilings without wiping sales.
 */
export async function seedVariants(): Promise<{ seeded: number } | { error: string }> {
  const client = db();
  if (!client) return { error: "No database configured." };

  const now = Date.now();
  const rows = allVariants.map((v) => ({
    id: v.id,
    slug: v.slug,
    size: v.size,
    allocated: v.allocated,
    updated_at: now,
  }));

  // onConflict ignoreDuplicates:false updates allocated but, because `sold` is
  // absent from the payload, leaves the sold column untouched.
  const { error } = await client.from("variants").upsert(rows, { onConflict: "id" });

  if (error) return { error: error.message };
  return { seeded: rows.length };
}

export async function setAllocation(id: string, allocated: number): Promise<number> {
  const client = db();
  if (!client) return -1;
  const { data, error } = await client.rpc("set_allocation", {
    p_variant_id: id,
    p_allocated: allocated,
  });
  if (error) {
    console.error("[stock] set_allocation failed", error);
    return -1;
  }
  return Number(data);
}
