import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { isPersistent } from "@/lib/supabase";
import { listOrders } from "@/lib/orders-store";
import { waitlistCount } from "@/lib/waitlist-store";
import { stockSnapshot, groupBySlug, dropTotals } from "@/lib/stock-store";
import { products } from "@/data/catalogue";
import { inr } from "@/lib/currency";
import { targets, drop } from "@/lib/brand";
import { OrderBoard } from "@/components/admin/OrderBoard";
import { StockGrid } from "@/components/admin/StockGrid";
import { SeedButton } from "@/components/admin/SeedButton";
import { SIZES } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Operations.
 *
 * Built around the launch plan's own decision system rather than as a generic
 * store admin: the numbers on this page are the ones that classify each design
 * as a WINNER, a POTENTIAL or a LOSER at the end of the 72 hours, and the KPI
 * strip is measured against the plan's stated 20–35 order target.
 */
export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const [orders, snapshot, waitlist] = await Promise.all([
    listOrders(300),
    stockSnapshot(),
    waitlistCount(),
  ]);

  const stock = groupBySlug(snapshot);
  const totals = dropTotals(snapshot);

  const paid = orders.filter((o) => o.paymentStatus === "paid");
  const revenue = paid.reduce((sum, o) => sum + o.total, 0);
  const collected = paid.reduce((sum, o) => sum + o.amountDueNow, 0);
  const pendingCash = paid.reduce((sum, o) => sum + o.amountOnDelivery, 0);
  const aov = paid.length ? Math.round(revenue / paid.length) : 0;
  const codShare = paid.length
    ? Math.round((paid.filter((o) => o.paymentMode === "cod").length / paid.length) * 100)
    : 0;

  /**
   * Any order the webhook could not fulfil — money captured against stock that
   * had already gone. Needs a human: refund, or cut one more.
   */
  const needsAttention = orders.filter(
    (o) => o.paymentStatus === "paid" && o.status === "confirmed" && o.total === 0,
  );

  /* Product-level demand, the input to the WINNERS/POTENTIAL/LOSERS call. */
  const demand = products
    .map((p) => {
      const s = stock.get(p.slug);
      const sold = s?.sold ?? 0;
      return {
        product: p,
        sold,
        available: s?.available ?? 0,
        allocated: s?.allocated ?? 0,
        rate: s?.allocated ? sold / s.allocated : 0,
        revenue: sold * p.price,
      };
    })
    .sort((a, b) => b.rate - a.rate);

  const kpis = [
    { k: "Paid orders", v: String(paid.length), sub: `target ${targets.orders.min}–${targets.orders.max}` },
    { k: "Revenue", v: inr(revenue), sub: `${inr(collected)} collected` },
    { k: "Avg order value", v: aov ? inr(aov) : "—", sub: `plan assumed ${inr(targets.averageSellingPrice)}` },
    { k: "Units claimed", v: `${totals.sold}/${totals.allocated}`, sub: `${Math.round(totals.claimedPct * 100)}% of the drop` },
    { k: "Cash to collect", v: inr(pendingCash), sub: `${codShare}% of orders are COD` },
    { k: "Waitlist", v: String(waitlist), sub: "early access" },
  ];

  return (
    <div className="shell py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate pb-6">
        <div>
          <h1 className="label text-bone">Operations</h1>
          <p className="label-sm mt-2 text-ash">
            {drop.code} — {drop.name}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/admin/waitlist" className="label text-ash transition-colors hover:text-bone">
            Waitlist
          </Link>
          <Link href="/" className="label text-ash transition-colors hover:text-bone">
            Storefront ↗
          </Link>
        </div>
      </header>

      {!isPersistent() && (
        <p className="mt-6 border border-ember bg-ember/10 p-4 text-sm text-bone">
          <strong>In-memory mode.</strong> No database is configured, so orders and stock reset
          whenever the server restarts and are not shared between instances. Set{" "}
          <code className="num text-noor">SUPABASE_URL</code> and{" "}
          <code className="num text-noor">SUPABASE_SERVICE_ROLE_KEY</code> before taking real
          orders.
        </p>
      )}

      {needsAttention.length > 0 && (
        <p className="mt-6 border border-ember bg-ember/10 p-4 text-sm text-bone">
          <strong>{needsAttention.length} order(s) need attention.</strong> Payment captured but
          stock could not be allocated — refund, or cut an extra unit.
        </p>
      )}

      {/* ── KPIs ─────────────────────────────────────────────────────────── */}
      <section className="mt-8">
        <h2 className="sr-only">Key numbers</h2>
        <dl className="grid gap-px border border-slate bg-slate sm:grid-cols-2 lg:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.k} className="bg-void p-5">
              <dt className="label-sm text-ash">{kpi.k}</dt>
              <dd className="num mt-3 text-2xl text-bone">{kpi.v}</dd>
              <p className="label-sm mt-2 text-ash/70">{kpi.sub}</p>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Product demand ───────────────────────────────────────────────── */}
      <section className="mt-12">
        <h2 className="label text-noor">Product-level demand</h2>
        <p className="mt-2 text-sm text-ash">
          Sell-through rate against allocation. The input to the winners / potential / losers call.
        </p>

        <div className="hide-scrollbar mt-5 overflow-x-auto border border-slate">
          <table className="w-full min-w-[46rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate">
                {["Design", "Stage", "Sold", "Left", "Sell-through", "Revenue", "Call"].map((h) => (
                  <th key={h} scope="col" className="label-sm px-4 py-3 text-left font-normal text-ash">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {demand.map((row) => {
                /* Thresholds from the plan's own language: high demand scales,
                 * moderate gets reworked, low gets discontinued. */
                const call =
                  row.rate >= 0.6
                    ? { label: "WINNER", tone: "text-ok" }
                    : row.rate >= 0.25
                      ? { label: "POTENTIAL", tone: "text-noor" }
                      : { label: "LOSER", tone: "text-ember" };

                return (
                  <tr key={row.product.slug} className="border-b border-slate last:border-0">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <Link
                        href={`/product/${row.product.slug}`}
                        className="label text-bone transition-colors hover:text-noor"
                      >
                        {row.product.name}
                      </Link>
                    </th>
                    <td className="label-sm px-4 py-3 text-ash">{row.product.stage}</td>
                    <td className="num px-4 py-3 text-bone">{row.sold}</td>
                    <td className="num px-4 py-3 text-ash">{row.available}</td>
                    <td className="num px-4 py-3 text-bone">{Math.round(row.rate * 100)}%</td>
                    <td className="num px-4 py-3 text-ash">{inr(row.revenue)}</td>
                    <td className={`label-sm px-4 py-3 ${call.tone}`}>{call.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Stock ────────────────────────────────────────────────────────── */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="label text-noor">Stock by size</h2>
          <SeedButton />
        </div>
        <p className="mt-2 text-sm text-ash">
          Available / allocated. Adjust an allocation when your supplier confirms they can cut more.
        </p>
        <StockGrid
          className="mt-5"
          sizes={[...SIZES]}
          rows={products.map((p) => ({
            slug: p.slug,
            name: p.name,
            sizes: SIZES.map((size) => {
              const v = snapshot.get(`${p.slug}:${size}`);
              return v
                ? {
                    size,
                    available: v.available,
                    allocated: v.allocated,
                    sold: v.sold,
                    held: v.held,
                  }
                : null;
            }),
          }))}
        />
      </section>

      {/* ── Orders ───────────────────────────────────────────────────────── */}
      <section className="mt-12">
        <h2 className="label text-noor">Orders</h2>
        <OrderBoard className="mt-5" orders={orders} />
      </section>
    </div>
  );
}
