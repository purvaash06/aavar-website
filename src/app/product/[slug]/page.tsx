import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductArt } from "@/components/brand/ProductArt";
import { ProductBuy } from "@/components/shop/ProductBuy";
import { ProductCard } from "@/components/shop/ProductCard";
import { Reveal } from "@/components/chrome/Reveal";
import { getProduct, products, sizesOf, siblingOf } from "@/data/catalogue";
import { brand, commerce, drop, journey } from "@/lib/brand";
import { stockSnapshot, groupBySlug } from "@/lib/stock-store";
import { variantId, type Size } from "@/lib/types";
import { SizeChart } from "@/components/shop/SizeChart";

export const dynamic = "force-dynamic";

/** Ten products; pre-rendering the shells costs nothing and helps first paint. */
export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Not found" };

  return {
    title: `${product.name} — ${drop.code}`,
    description: `${product.tagline}. ${product.fabric}. ${drop.unitsPerDesign} made.`,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      title: `${product.name} — ${brand.name}`,
      description: product.tagline,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const snapshot = await stockSnapshot();
  const grouped = groupBySlug(snapshot);
  const sizes = sizesOf(product);
  const mine = grouped.get(product.slug);
  const sibling = siblingOf(product);
  const stage = journey.find((s) => s.id === product.stage);

  // Flatten to the plain shape the client component wants.
  const stockBySize: Record<string, { available: number; allocated: number; sold: number }> = {};
  for (const size of sizes) {
    const v = snapshot.get(variantId(product.slug, size as Size));
    stockBySize[size] = {
      available: v?.available ?? 0,
      allocated: v?.allocated ?? 0,
      sold: v?.sold ?? 0,
    };
  }

  const soldOut = mine?.soldOut ?? false;

  /**
   * Product structured data.
   *
   * Availability is real, so Google shows an accurate in-stock state rather
   * than sending people to a sold-out page from search.
   */
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.story,
    sku: product.sku,
    brand: { "@type": "Brand", name: brand.name },
    material: product.fabric,
    color: product.colourway,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: soldOut
        ? "https://schema.org/SoldOut"
        : "https://schema.org/InStock",
      url: `${brand.url}/product/${product.slug}`,
      seller: { "@type": "Organization", name: brand.name },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Product data is authored by us, not user input.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="shell pt-28 md:pt-36">
        <nav aria-label="Breadcrumb" className="label-sm text-ash">
          <Link href="/drop/001" className="transition-colors hover:text-bone">
            {drop.code}
          </Link>
          <span className="mx-2 text-ash/50">/</span>
          <span className="text-bone">{product.name}</span>
        </nav>
      </div>

      <div className="shell grid gap-10 pb-16 pt-8 md:grid-cols-2 md:gap-16 md:pb-24">
        {/* ── Imagery ────────────────────────────────────────────────────── */}
        <div className="grid gap-3">
          <ProductArt product={product} feature className="aspect-[4/5] w-full" />
          <div className="grid grid-cols-2 gap-3">
            {/* Two more plates so the gallery reads as a real product page.
                Replace with the second and third photographs. */}
            <ProductArt product={product} feature className="aspect-square w-full" />
            <ProductArt product={product} feature className="aspect-square w-full" />
          </div>
        </div>

        {/* ── Buy ────────────────────────────────────────────────────────── */}
        {/* min-w-0: a grid item defaults to min-width:auto, so the size chart's
            min-width would widen this whole track instead of scrolling inside
            its own container — and take the page with it on a phone. */}
        <div className="min-w-0 md:sticky md:top-28 md:self-start">
          {stage && (
            <Link
              href={`/story#${stage.id}`}
              className="label text-noor transition-opacity hover:opacity-70"
            >
              {stage.index} — {stage.title}
            </Link>
          )}

          <h1 className="display-sm mt-4">{product.name}</h1>
          <p className="mt-3 text-base text-ash">{product.tagline}</p>

          <ProductBuy product={product} stock={stockBySize} sizes={sizes} />

          <div className="mt-10 border-t border-slate pt-8">
            <p className="text-sm leading-relaxed text-bone/90">{product.story}</p>
          </div>

          <dl className="mt-8 grid gap-px border border-slate bg-slate text-sm sm:grid-cols-2">
            {[
              ["Fabric", product.fabric],
              ["Fit", product.fit],
              ["Colourway", product.colourway],
              ["SKU", product.sku],
            ].map(([k, v]) => (
              <div key={k} className="bg-void p-4">
                <dt className="label-sm text-ash">{k}</dt>
                <dd className="mt-2 text-bone">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 space-y-8">
            <section>
              <h2 className="label text-bone">Details</h2>
              <ul className="mt-4 space-y-2.5">
                {product.details.map((d) => (
                  <li key={d} className="flex gap-3 text-sm text-ash">
                    <span aria-hidden="true" className="mt-2 block h-px w-3 shrink-0 bg-noor" />
                    {d}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="label text-bone">Care</h2>
              <ul className="mt-4 space-y-2.5">
                {product.care.map((c) => (
                  <li key={c} className="flex gap-3 text-sm text-ash">
                    <span aria-hidden="true" className="mt-2 block h-px w-3 shrink-0 bg-slate" />
                    {c}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="label text-bone">Size guide</h2>
              <SizeChart category={product.category} className="mt-4" />
            </section>

            <section>
              <h2 className="label text-bone">Shipping &amp; returns</h2>
              <p className="mt-4 text-sm leading-relaxed text-ash">
                Dispatched in {commerce.dispatchDays}, delivered in {commerce.deliveryDays}.{" "}
                {commerce.returnWindowDays}-day exchange on size — see{" "}
                <Link href="/policies/returns" className="text-bone underline underline-offset-4">
                  returns
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </div>

      {/* ── Same stage ─────────────────────────────────────────────────────── */}
      {sibling && (
        <section className="border-t border-slate">
          <div className="shell section">
            <Reveal>
              <p className="label text-noor">Same stage</p>
              <h2 className="display-sm mt-4">
                {stage?.title} — the other piece
              </h2>
            </Reveal>
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
              <Reveal>
                <ProductCard product={sibling} stock={grouped.get(sibling.slug)} />
              </Reveal>
              {products
                .filter((p) => p.slug !== product.slug && p.slug !== sibling.slug)
                .slice(0, 3)
                .map((p, i) => (
                  <Reveal key={p.slug} delay={(i + 1) * 70}>
                    <ProductCard product={p} stock={grouped.get(p.slug)} />
                  </Reveal>
                ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
