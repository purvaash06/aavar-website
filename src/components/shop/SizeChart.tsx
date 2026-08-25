import type { Category } from "@/lib/types";

/**
 * Size charts, in inches, as garment measurements rather than body
 * measurements.
 *
 * This is the single highest-leverage piece of content on an apparel PDP in
 * India: size uncertainty is the main reason a cart is abandoned, and a size
 * exchange on a private-label drop costs both shipping legs. Measurements are
 * given flat-garment because that is what a customer can check against a shirt
 * they already own, which is the only comparison that actually works over a
 * phone.
 *
 * PLACEHOLDER NUMBERS. Replace with the tech pack from your supplier before
 * launch — a wrong chart is worse than no chart.
 */

type Row = { size: string; chest: string; length: string; shoulder: string; sleeve: string };

const CHARTS: Record<Category, Row[]> = {
  tee: [
    { size: "XS", chest: "36", length: "26", shoulder: "16.5", sleeve: "7.5" },
    { size: "S", chest: "38", length: "27", shoulder: "17.5", sleeve: "8" },
    { size: "M", chest: "40", length: "28", shoulder: "18.5", sleeve: "8.5" },
    { size: "L", chest: "42", length: "29", shoulder: "19.5", sleeve: "9" },
    { size: "XL", chest: "44", length: "30", shoulder: "20.5", sleeve: "9.5" },
    { size: "XXL", chest: "46", length: "31", shoulder: "21.5", sleeve: "10" },
  ],
  oversized: [
    { size: "S", chest: "42", length: "27", shoulder: "20", sleeve: "8.5" },
    { size: "M", chest: "44", length: "28", shoulder: "21", sleeve: "9" },
    { size: "L", chest: "46", length: "29", shoulder: "22", sleeve: "9.5" },
    { size: "XL", chest: "48", length: "30", shoulder: "23", sleeve: "10" },
    { size: "XXL", chest: "50", length: "31", shoulder: "24", sleeve: "10.5" },
  ],
  hoodie: [
    { size: "S", chest: "44", length: "27", shoulder: "21", sleeve: "23" },
    { size: "M", chest: "46", length: "28", shoulder: "22", sleeve: "23.5" },
    { size: "L", chest: "48", length: "29", shoulder: "23", sleeve: "24" },
    { size: "XL", chest: "50", length: "30", shoulder: "24", sleeve: "24.5" },
    { size: "XXL", chest: "52", length: "31", shoulder: "25", sleeve: "25" },
  ],
  shirt: [
    { size: "S", chest: "42", length: "28", shoulder: "19", sleeve: "9" },
    { size: "M", chest: "44", length: "29", shoulder: "20", sleeve: "9.5" },
    { size: "L", chest: "46", length: "30", shoulder: "21", sleeve: "10" },
    { size: "XL", chest: "48", length: "31", shoulder: "22", sleeve: "10.5" },
    { size: "XXL", chest: "50", length: "32", shoulder: "23", sleeve: "11" },
  ],
  cargo: [
    { size: "S", chest: "30", length: "39", shoulder: "—", sleeve: "—" },
    { size: "M", chest: "32", length: "40", shoulder: "—", sleeve: "—" },
    { size: "L", chest: "34", length: "41", shoulder: "—", sleeve: "—" },
    { size: "XL", chest: "36", length: "42", shoulder: "—", sleeve: "—" },
    { size: "XXL", chest: "38", length: "42", shoulder: "—", sleeve: "—" },
  ],
  jacket: [
    { size: "S", chest: "44", length: "27", shoulder: "20.5", sleeve: "24" },
    { size: "M", chest: "46", length: "28", shoulder: "21.5", sleeve: "24.5" },
    { size: "L", chest: "48", length: "29", shoulder: "22.5", sleeve: "25" },
    { size: "XL", chest: "50", length: "30", shoulder: "23.5", sleeve: "25.5" },
    { size: "XXL", chest: "52", length: "31", shoulder: "24.5", sleeve: "26" },
  ],
};

/** Waist rather than chest on bottoms — the header has to follow the garment. */
const FIRST_COLUMN: Partial<Record<Category, string>> = { cargo: "Waist" };

export function SizeChart({
  category,
  className,
}: {
  category: Category;
  className?: string;
}) {
  const rows = CHARTS[category];

  return (
    <div className={className}>
      {/* Narrow phones cannot fit five columns; scroll the table, never the page. */}
      <div className="hide-scrollbar overflow-x-auto border border-slate">
        <table className="w-full min-w-[26rem] border-collapse text-sm">
          <caption className="sr-only">
            Garment measurements in inches for {category}
          </caption>
          <thead>
            <tr className="border-b border-slate">
              {["Size", FIRST_COLUMN[category] ?? "Chest", "Length", "Shoulder", "Sleeve"].map(
                (h) => (
                  <th
                    key={h}
                    scope="col"
                    className="label-sm px-3 py-3 text-left font-normal text-ash"
                  >
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size} className="border-b border-slate last:border-0">
                <th scope="row" className="num px-3 py-3 text-left font-normal text-noor">
                  {row.size}
                </th>
                <td className="num px-3 py-3 text-bone">{row.chest}</td>
                <td className="num px-3 py-3 text-bone">{row.length}</td>
                <td className="num px-3 py-3 text-bone">{row.shoulder}</td>
                <td className="num px-3 py-3 text-bone">{row.sleeve}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-ash">
        Flat-garment measurements in inches, ±0.5&quot; tolerance. Lay a piece you already own flat
        and compare. Between sizes on an oversized fit? Take the smaller one.
      </p>
    </div>
  );
}
