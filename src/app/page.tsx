import Link from "next/link";
import type { Metadata } from "next";
import { AavarMark } from "@/components/brand/Logo";
import { ProductCard } from "@/components/shop/ProductCard";
import { DropMeter } from "@/components/shop/DropMeter";
import { Reveal } from "@/components/chrome/Reveal";
import { products } from "@/data/catalogue";
import { brand, drop, commerce, journey } from "@/lib/brand";
import { stockSnapshot, groupBySlug, dropTotals } from "@/lib/stock-store";
import { inr } from "@/lib/currency";

/**
 * The landing page is the Day 3 brand reveal surface: the first thing a
 * creator's audience sees when they tap the link in bio at 12:00.
 *
 * Rendered dynamically because the drop counter and every SOLD OUT badge must
 * be true at paint. During a launch push a 60-second-stale page is a page that
 * sells something that is gone.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${brand.name} — ${drop.code} / ${drop.name}`,
  description: `${drop.designs} designs. ${drop.unitsPerDesign} of each. ${brand.essence}`,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const snapshot = await stockSnapshot();
  const stock = groupBySlug(snapshot);
  const totals = dropTotals(snapshot);

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="veil relative flex min-h-dvh flex-col justify-end overflow-hidden">
        {/* A single large mark, bled off the top-right. Establishes the symbol
            before the wordmark is even read. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-[18%] -top-[8%] text-bone/[0.045] md:-right-[6%]"
        >
          <AavarMark size={760} />
        </div>

        <div className="shell relative w-full pb-16 pt-32 md:pb-24">
          <Reveal>
            <p className="label text-noor">
              {drop.code} — {drop.name}
            </p>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="display mt-6 max-w-[16ch]">
              Becoming
              <br />
              something
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-8 max-w-lg text-base leading-relaxed text-ash md:text-lg">
              Dark mythology, made wearable. Ten designs drawn from the five stages of the
              journey — Maya to Legacy. {drop.unitsPerDesign} of each, and then it is gone.
            </p>
          </Reveal>

          <Reveal delay={240}>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/drop/001" className="btn btn-noor">
                Shop {drop.code}
              </Link>
              <Link href="/story" className="btn btn-ghost">
                Why AAVAR exists
              </Link>
            </div>
          </Reveal>

          <Reveal delay={320}>
            <DropMeter
              sold={totals.sold}
              allocated={totals.allocated}
              feature
              className="mt-14 max-w-xl"
            />
          </Reveal>
        </div>
      </section>

      {/* ── Manifesto ────────────────────────────────────────────────────── */}
      <section className="border-y border-slate bg-smoke">
        <div className="shell py-20 md:py-28">
          <Reveal>
            <p className="display-sm max-w-4xl text-balance">
              This is not just clothing.
              <br />
              <span className="text-ash">This is identity in evolution.</span>
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── The collection ───────────────────────────────────────────────── */}
      <section className="section">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="label text-noor">The collection</p>
              <h2 className="display-sm mt-4">
                {drop.code} — {drop.name}
              </h2>
            </div>
            <Link href="/drop/001" className="label text-ash transition-colors hover:text-bone">
              See all {drop.designs} →
            </Link>
          </Reveal>

          <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            {products.slice(0, 8).map((product, i) => (
              <Reveal key={product.slug} delay={(i % 4) * 70}>
                <ProductCard
                  product={product}
                  stock={stock.get(product.slug)}
                  priority={i < 4}
                />
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-14 flex justify-center">
            <Link href="/drop/001" className="btn btn-ghost">
              View the full drop
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── The journey ──────────────────────────────────────────────────── */}
      <section className="veil border-y border-slate bg-smoke">
        <div className="shell section">
          <Reveal>
            <p className="label text-noor">The journey</p>
            <h2 className="display-sm mt-4 max-w-2xl">
              Five stages. The collection is built on them.
            </h2>
          </Reveal>

          <ol className="mt-14 grid gap-px border border-slate bg-slate md:grid-cols-5">
            {journey.map((stage, i) => (
              <Reveal
                key={stage.id}
                as="li"
                delay={i * 60}
                className="flex flex-col bg-void p-6 md:p-7"
              >
                <span className="num label-sm text-noor">{stage.index}</span>
                <h3 className="label mt-5 text-bone">{stage.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-ash">{stage.line}</p>
              </Reveal>
            ))}
          </ol>

          <Reveal className="mt-12">
            <Link href="/story" className="btn btn-ghost">
              Read the full story
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ── How the drop works ───────────────────────────────────────────── */}
      <section className="section">
        <div className="shell">
          <Reveal>
            <p className="label text-noor">How this works</p>
            <h2 className="display-sm mt-4 max-w-2xl">No artificial scarcity.</h2>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-ash">
              The numbers on this site are the real numbers. When a size is gone from the counter,
              it is gone from the warehouse.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-px border border-slate bg-slate md:grid-cols-3">
            {[
              {
                k: `${drop.unitsPerDesign} per design`,
                v: `${drop.designs} designs, ${drop.unitsPerDesign} units of each. ${drop.designs * drop.unitsPerDesign} pieces in the entire drop. When the allocation is claimed, the design retires.`,
              },
              {
                k: "No restocks",
                v: "ORIGIN will not be reprinted. If a piece works, its successor appears in DROP 002 — as a new design, not a repeat.",
              },
              {
                k: `Dispatch in ${commerce.dispatchDays}`,
                v: `Delivered in ${commerce.deliveryDays} across India. Free shipping over ${inr(commerce.freeShippingAbove)}. ${commerce.returnWindowDays}-day exchange on size.`,
              },
            ].map((item, i) => (
              <Reveal key={item.k} delay={i * 70} className="bg-void p-7 md:p-9">
                <h3 className="label text-bone">{item.k}</h3>
                <p className="mt-5 text-sm leading-relaxed text-ash">{item.v}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Founder / NOORVANSH ──────────────────────────────────────────── */}
      <section className="border-t border-slate bg-smoke">
        <div className="shell section">
          <div className="grid gap-12 md:grid-cols-2 md:items-center md:gap-20">
            <Reveal>
              <p className="label text-noor">{brand.successor.name}</p>
              <h2 className="display-sm mt-4">The light that remains.</h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-ash">
                {brand.successor.meaning} AAVAR is the becoming. What follows it is the lineage —
                and it is already being drawn.
              </p>
              <Link href="/story#noorvansh" className="btn btn-ghost mt-8">
                Where this is going
              </Link>
            </Reveal>

            <Reveal delay={100} className="flex justify-center">
              <div className="veil flex aspect-square w-full max-w-sm items-center justify-center border border-slate">
                <AavarMark size={168} luminous />
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
