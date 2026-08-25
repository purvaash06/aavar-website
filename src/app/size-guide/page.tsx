import type { Metadata } from "next";
import Link from "next/link";
import { SizeChart } from "@/components/shop/SizeChart";
import { products } from "@/data/catalogue";
import type { Category } from "@/lib/types";

export const metadata: Metadata = {
  title: "Size guide",
  description: "Flat-garment measurements in inches for every fit in the collection.",
  alternates: { canonical: "/size-guide" },
};

const LABELS: Record<Category, string> = {
  tee: "Regular tees",
  oversized: "Oversized tees",
  hoodie: "Hoodies",
  shirt: "Shirts",
  cargo: "Bottoms",
  jacket: "Jackets",
};

/**
 * One page with every chart, linked from the footer.
 *
 * Only renders the categories actually present in the current drop — an empty
 * "Jackets" table on a collection with no jackets is a broken promise.
 */
export default function SizeGuidePage() {
  const categories = [...new Set(products.map((p) => p.category))];

  return (
    <div className="shell pb-24 pt-32 md:pt-44">
      <div className="mx-auto max-w-3xl">
        <h1 className="display-sm">Size guide</h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ash">
          All measurements are of the garment laid flat, in inches, with a ±0.5&quot; tolerance.
          The most reliable way to size is to measure a piece you already wear and like, and match
          it to the table.
        </p>

        <div className="mt-14 space-y-16">
          {categories.map((category) => (
            <section key={category}>
              <h2 className="label text-noor">{LABELS[category]}</h2>
              <p className="mt-3 text-sm text-ash">
                {products
                  .filter((p) => p.category === category)
                  .map((p) => p.name)
                  .join(" · ")}
              </p>
              <SizeChart category={category} className="mt-5" />
            </section>
          ))}
        </div>

        <div className="mt-16 border-t border-slate pt-8">
          <h2 className="label text-bone">How to measure</h2>
          <ol className="mt-5 space-y-4 text-sm leading-relaxed text-ash">
            <li>
              <span className="num text-noor">01</span> — Lay the garment flat on a hard surface and
              smooth out the creases.
            </li>
            <li>
              <span className="num text-noor">02</span> — Chest: measure straight across, one inch
              below the armhole, and don&rsquo;t double it.
            </li>
            <li>
              <span className="num text-noor">03</span> — Length: from the highest point of the
              shoulder straight down to the hem.
            </li>
            <li>
              <span className="num text-noor">04</span> — Shoulder: seam to seam across the back.
            </li>
          </ol>

          <p className="mt-8 text-sm text-ash">
            Still unsure?{" "}
            <Link href="/contact" className="text-bone underline underline-offset-4">
              Message us
            </Link>{" "}
            with your height and usual size and we&rsquo;ll tell you straight.
          </p>
        </div>
      </div>
    </div>
  );
}
