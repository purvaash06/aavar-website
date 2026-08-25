import { NextResponse } from "next/server";
import { getProduct } from "@/data/catalogue";
import { stockSnapshot, groupBySlug, dropTotals } from "@/lib/stock-store";
import { variantId, type Size } from "@/lib/types";

/**
 * Live availability.
 *
 * Read by product pages when a tab regains focus, so someone who left five
 * tabs open during the launch push isn't looking at stale sizes.
 *
 * Never cached: a cached availability endpoint is worse than none, because it
 * is confidently wrong at exactly the moment it matters.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug");
  const snapshot = await stockSnapshot();

  if (!slug) {
    const totals = dropTotals(snapshot);
    const grouped = groupBySlug(snapshot);

    return NextResponse.json(
      {
        drop: totals,
        products: Object.fromEntries(
          [...grouped.values()].map((p) => [
            p.slug,
            { available: p.available, sold: p.sold, soldOut: p.soldOut },
          ]),
        ),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const product = getProduct(slug);
  if (!product) {
    return NextResponse.json({ error: "Unknown design." }, { status: 404 });
  }

  const sizes: Record<string, { available: number; allocated: number; sold: number }> = {};
  let available = 0;

  for (const size of Object.keys(product.allocation) as Size[]) {
    if ((product.allocation[size] ?? 0) === 0) continue;
    const v = snapshot.get(variantId(product.slug, size));
    sizes[size] = {
      available: v?.available ?? 0,
      allocated: v?.allocated ?? 0,
      sold: v?.sold ?? 0,
    };
    available += v?.available ?? 0;
  }

  return NextResponse.json(
    { slug: product.slug, sizes, available, soldOut: available <= 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}
