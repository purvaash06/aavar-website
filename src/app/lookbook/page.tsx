import type { Metadata } from "next";
import Link from "next/link";
import { ProductArt } from "@/components/brand/ProductArt";
import { Reveal } from "@/components/chrome/Reveal";
import { products } from "@/data/catalogue";
import { drop, journey } from "@/lib/brand";
import { stockSnapshot, groupBySlug } from "@/lib/stock-store";
import { inr } from "@/lib/currency";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lookbook",
  description: `${drop.code} — ${drop.name}. The full collection, shot as an editorial.`,
  alternates: { canonical: "/lookbook" },
};

/**
 * The editorial view.
 *
 * Deliberately not a second product grid. An asymmetric ladder of full-bleed
 * and offset plates, sized by the stage each piece belongs to, so it reads as a
 * campaign rather than a catalogue — this is the page a creator screenshots.
 *
 * The layout intentionally varies per row instead of repeating a two-column
 * rhythm; the pattern below is fixed rather than random so the page renders
 * identically on the server and the client.
 */

/** Per-index layout: column span and aspect, cycling every six. */
const LAYOUT = [
  { span: "md:col-span-7", aspect: "aspect-[4/5]", offset: "" },
  { span: "md:col-span-5", aspect: "aspect-[3/4]", offset: "md:mt-24" },
  { span: "md:col-span-5", aspect: "aspect-square", offset: "" },
  { span: "md:col-span-7", aspect: "aspect-[16/11]", offset: "md:mt-16" },
  { span: "md:col-span-12", aspect: "aspect-[16/9]", offset: "" },
  { span: "md:col-span-6", aspect: "aspect-[4/5]", offset: "" },
] as const;

export default async function LookbookPage() {
  const snapshot = await stockSnapshot();
  const stock = groupBySlug(snapshot);

  return (
    <>
      <header className="veil border-b border-slate">
        <div className="shell pb-16 pt-32 md:pb-20 md:pt-44">
          <Reveal>
            <p className="label text-noor">Lookbook</p>
            <h1 className="display mt-6">
              {drop.code}
              <br />
              <span className="text-ash">{drop.name}</span>
            </h1>
            <p className="mt-8 max-w-lg text-base leading-relaxed text-ash">
              Ten pieces, five stages. Shot as one continuous descent from illusion to legacy.
            </p>
          </Reveal>
        </div>
      </header>

      <div className="shell section">
        <div className="grid grid-cols-1 gap-x-6 gap-y-16 md:grid-cols-12">
          {products.map((product, i) => {
            const layout = LAYOUT[i % LAYOUT.length];
            const stage = journey.find((s) => s.id === product.stage);
            const soldOut = stock.get(product.slug)?.soldOut ?? false;

            return (
              <Reveal
                key={product.slug}
                delay={(i % 2) * 90}
                className={`${layout.span} ${layout.offset}`}
              >
                <Link href={`/product/${product.slug}`} className="group block">
                  <div className="relative overflow-hidden">
                    <ProductArt
                      product={product}
                      feature
                      priority={i < 2}
                      className={`${layout.aspect} w-full transition-transform duration-[1.4s] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]`}
                    />
                    {soldOut && (
                      <div className="absolute inset-0 flex items-center justify-center bg-void/70">
                        <span className="label border border-ember px-4 py-2.5 text-ember">
                          Sold out
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <p className="label-sm text-noor">
                        {stage?.index} — {stage?.title}
                      </p>
                      <h2 className="label mt-3 text-bone transition-colors group-hover:text-noor">
                        {product.name}
                      </h2>
                      <p className="mt-2.5 max-w-sm text-sm leading-snug text-ash">
                        {product.tagline}
                      </p>
                    </div>
                    <span className="num shrink-0 text-sm text-bone">{inr(product.price)}</span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-24 text-center">
          <Link href="/drop/001" className="btn btn-noor">
            Shop {drop.code}
          </Link>
        </Reveal>
      </div>
    </>
  );
}
