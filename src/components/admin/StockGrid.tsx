"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Size } from "@/lib/types";

/**
 * Availability per design per size, and the one place an allocation can be
 * changed.
 *
 * Raising an allocation is the mechanical half of the plan's post-launch
 * decision system: a WINNER sells out, the supplier confirms they can cut
 * another run, and the ceiling moves. Lowering it below what has already sold
 * is refused by the database, not by this component.
 */

type Cell = { size: Size; available: number; allocated: number; sold: number; held: number } | null;

type Row = { slug: string; name: string; sizes: Cell[] };

export function StockGrid({
  rows,
  sizes,
  className,
}: {
  rows: Row[];
  sizes: Size[];
  className?: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(slug: string, size: Size) {
    const allocated = Number(value);
    if (!Number.isFinite(allocated) || allocated < 0) return;

    setBusy(true);
    try {
      await fetch("/api/admin/stock", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: `${slug}:${size}`, allocated }),
      });
      setEditing(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <div className="hide-scrollbar overflow-x-auto border border-slate">
        <table className="w-full min-w-[44rem] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate">
              <th scope="col" className="label-sm px-4 py-3 text-left font-normal text-ash">
                Design
              </th>
              {sizes.map((s) => (
                <th
                  key={s}
                  scope="col"
                  className="num label-sm px-3 py-3 text-center font-normal text-ash"
                >
                  {s}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.map((row) => (
              <tr key={row.slug} className="border-b border-slate last:border-0">
                <th scope="row" className="label px-4 py-3 text-left font-normal text-bone">
                  {row.name}
                </th>

                {row.sizes.map((cell, i) => {
                  const size = sizes[i];
                  const key = `${row.slug}:${size}`;

                  // The design was never cut in this size.
                  if (!cell) {
                    return (
                      <td key={key} className="px-3 py-3 text-center text-ash/25">
                        —
                      </td>
                    );
                  }

                  const gone = cell.available <= 0;

                  if (editing === key) {
                    return (
                      <td key={key} className="px-2 py-2 text-center">
                        <input
                          type="number"
                          className="field num w-16 px-2 py-1 text-center"
                          value={value}
                          min={cell.sold}
                          onChange={(e) => setValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") void save(row.slug, size);
                            if (e.key === "Escape") setEditing(null);
                          }}
                          onBlur={() => void save(row.slug, size)}
                          disabled={busy}
                          autoFocus
                          aria-label={`Allocation for ${row.name} size ${size}`}
                        />
                      </td>
                    );
                  }

                  return (
                    <td key={key} className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(key);
                          setValue(String(cell.allocated));
                        }}
                        className="num inline-flex flex-col items-center gap-1 px-2 py-1 transition-colors hover:bg-smoke"
                        title={`${cell.sold} sold · ${cell.held} held · click to change the allocation`}
                      >
                        <span className={gone ? "text-ember" : "text-bone"}>{cell.available}</span>
                        <span className="text-[10px] text-ash/60">/{cell.allocated}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-ash">
        Available / allocated. Tap a number to change the allocation — it can never go below what
        has already sold.
      </p>
    </div>
  );
}
