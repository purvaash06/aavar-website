import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { listWaitlist } from "@/lib/waitlist-store";
import { SIZES } from "@/lib/types";
import { WaitlistExport } from "@/components/admin/WaitlistExport";

export const dynamic = "force-dynamic";

/**
 * The waitlist.
 *
 * The most durable asset the first 72 hours produce — it survives a bad drop,
 * which the inventory does not. The size histogram is the actionable part: it
 * is real demand data for DROP 002's allocation curve, gathered before any
 * money is committed to fabric.
 */
export default async function AdminWaitlistPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const entries = await listWaitlist(2000);

  const sizeCounts = SIZES.map((size) => ({
    size,
    count: entries.filter((e) => e.size === size).length,
  }));
  const sized = sizeCounts.reduce((n, s) => n + s.count, 0);
  const peak = Math.max(1, ...sizeCounts.map((s) => s.count));

  const bySource = [...new Set(entries.map((e) => e.source ?? "unknown"))]
    .map((source) => ({ source, count: entries.filter((e) => (e.source ?? "unknown") === source).length }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="shell py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate pb-6">
        <div>
          <h1 className="label text-bone">Waitlist</h1>
          <p className="label-sm mt-2 text-ash">
            <span className="num text-noor">{entries.length}</span> registered
          </p>
        </div>

        <div className="flex items-center gap-4">
          <WaitlistExport entries={entries} />
          <Link href="/admin" className="label text-ash transition-colors hover:text-bone">
            ← Operations
          </Link>
        </div>
      </header>

      {entries.length === 0 ? (
        <p className="mt-10 border border-slate p-10 text-center text-sm text-ash">
          Nobody on the list yet.
        </p>
      ) : (
        <>
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="label text-noor">Size demand</h2>
              <p className="mt-2 text-sm text-ash">
                <span className="num">{sized}</span> of {entries.length} told us their size. Use
                this to cut DROP 002.
              </p>

              <dl className="mt-5 space-y-3">
                {sizeCounts.map((s) => (
                  <div key={s.size} className="flex items-center gap-4">
                    <dt className="num label w-10 shrink-0 text-ash">{s.size}</dt>
                    <dd className="flex flex-1 items-center gap-3">
                      <span
                        className="block h-2 bg-noor transition-[width]"
                        style={{ width: `${(s.count / peak) * 100}%`, minWidth: s.count ? 2 : 0 }}
                      />
                      <span className="num text-sm text-bone">{s.count}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section>
              <h2 className="label text-noor">Where they came from</h2>
              <dl className="mt-5 grid gap-px border border-slate bg-slate">
                {bySource.map((s) => (
                  <div key={s.source} className="flex justify-between bg-void px-4 py-3">
                    <dt className="label-sm text-ash">{s.source}</dt>
                    <dd className="num text-sm text-bone">{s.count}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <section className="mt-12">
            <h2 className="label text-noor">Everyone</h2>
            <div className="hide-scrollbar mt-5 overflow-x-auto border border-slate">
              <table className="w-full min-w-[40rem] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate">
                    {["Name", "Email", "Mobile", "Size", "Source", "Joined"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="label-sm px-4 py-3 text-left font-normal text-ash"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className="border-b border-slate last:border-0">
                      <td className="px-4 py-3 text-bone">{e.name ?? "—"}</td>
                      <td className="px-4 py-3 text-ash">{e.email ?? "—"}</td>
                      <td className="num px-4 py-3 text-ash">{e.phone ?? "—"}</td>
                      <td className="num px-4 py-3 text-noor">{e.size ?? "—"}</td>
                      <td className="label-sm px-4 py-3 text-ash">{e.source ?? "—"}</td>
                      <td className="num px-4 py-3 text-ash">
                        {new Date(e.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
