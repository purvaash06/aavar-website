"use client";

import type { WaitlistEntry } from "@/lib/types";

/**
 * CSV export.
 *
 * The list has to leave this site to be useful — into a WhatsApp broadcast, a
 * Meta custom audience, or an email tool. Built in the browser from data the
 * page already has, so there is no export endpoint to secure.
 */

function toCsv(entries: readonly WaitlistEntry[]): string {
  const header = ["name", "email", "phone", "size", "source", "joined"];

  /* A name containing a comma, a quote or a newline will corrupt the file — and
   * worse, a value starting with =, +, - or @ is executed as a formula when the
   * CSV is opened in Excel or Sheets. Prefix those with a quote. */
  const cell = (value: string | undefined) => {
    const raw = value ?? "";
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const rows = entries.map((e) =>
    [
      cell(e.name),
      cell(e.email),
      cell(e.phone),
      cell(e.size),
      cell(e.source),
      cell(new Date(e.createdAt).toISOString()),
    ].join(","),
  );

  return [header.join(","), ...rows].join("\r\n");
}

export function WaitlistExport({ entries }: { entries: readonly WaitlistEntry[] }) {
  function download() {
    // BOM so Excel opens it as UTF-8 rather than mangling non-ASCII names.
    const blob = new Blob(["﻿", toCsv(entries)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `aavar-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={entries.length === 0}
      className="label border border-slate px-3 py-2 text-ash transition-colors hover:text-bone disabled:opacity-40"
    >
      Export CSV
    </button>
  );
}
