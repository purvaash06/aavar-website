import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/shop/ProductCard";
import { DropMeter } from "@/components/shop/DropMeter";
import { Reveal } from "@/components/chrome/Reveal";
import { productsByStage } from "@/data/catalogue";
import { brand, drop, journey } from "@/lib/brand";
import { stockSnapshot, groupBySlug, dropTotals } from "@/lib/stock-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${drop.code} — ${drop.name}`,
  description: `${drop.designs} designs across the five stages of the journey. ${drop.unitsPerDesign} of each. ${drop.designs * drop.unitsPerDesign} pieces total.`,
  alternates: { canonical: "/drop/001" },
};

/**
 * The full collection, grouped by stage.
 *
 * Grouping is the argument: ten tees in a flat grid is a shop, ten pieces
 * walking Maya → Legacy is a collection. It also gives the 2pm collection
 * reveal on launch day a structure to unfold rather than one long scroll.
 */
export default async function DropPage() {
  const snapshot = await stockSnapshot();
  const stock = groupBySlug(snapshot);
  const totals = dropTotals(snapshot);

  return (
    <>
      <header className="veil border-b border-slate">
        <div className="shell pb-16 pt-32 md:pb-20 md:pt-44">
          <Reveal>
            <p className="label text-noor">{brand.name}</p>
            <h1 className="display mt-6">
              {drop.code}
              <br />
              <span className="text-ash">{drop.name}</span>
            </h1>
          </Reveal>

          <Reveal delay={100}>
            <p className="mt-8 max-w-xl text-base leading-relaxed text-ash">{drop.premise}</p>
          </Reveal>

          <Reveal delay={180}>
            <DropMeter
              sold={totals.sold}
              allocated={totals.allocated}
              feature
              className="mt-12 max-w-xl"
            />
          </Reveal>
        </div>
      </header>

      {productsByStage.map((group, groupIndex) => {
        const stage = journey.find((s) => s.id === group.stage);
        if (!stage || group.items.length === 0) return null;

        return (
          <section
            key={group.stage}
            id={group.stage}
            className={groupIndex % 2 === 1 ? "border-y border-slate bg-smoke" : ""}
          >
            <div className="shell section">
              <Reveal className="grid gap-8 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-16">
                <div className="md:sticky md:top-28 md:self-start">
                  <span className="num label text-noor">{stage.index}</span>
                  <h2 className="display-sm mt-4">{stage.title}</h2>
                  <p className="mt-4 text-sm text-bone/90">{stage.line}</p>
                  <p className="mt-5 text-sm leading-relaxed text-ash">{stage.body}</p>
                </div>

                <div className="grid grid-cols-2 gap-x-5 gap-y-12">
                  {group.items.map((product, i) => (
                    <Reveal key={product.slug} delay={i * 80}>
                      <ProductCard
                        product={product}
                        stock={stock.get(product.slug)}
                        priority={groupIndex === 0}
                      />
                    </Reveal>
                  ))}
                </div>
              </Reveal>
            </div>
          </section>
        );
      })}

      <section className="border-t border-slate">
        <div className="shell section text-center">
          <Reveal>
            <h2 className="display-sm mx-auto max-w-2xl">
              When the allocation is claimed, it&rsquo;s claimed.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-ash">
              ORIGIN will not be reprinted. Get on the list and you&rsquo;ll see DROP 002 first.
            </p>
            <Link href="/waitlist" className="btn btn-noor mt-9">
              Get early access
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
