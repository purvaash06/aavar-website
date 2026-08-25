"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Push the catalogue's allocations into the database.
 *
 * Needed once after applying the schema, and again after any change to the
 * catalogue's size curves. Idempotent — existing rows keep their `sold` and
 * only the ceiling is refreshed — so pressing it twice is harmless.
 */
export function SeedButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function seed() {
    setState("busy");
    try {
      const response = await fetch("/api/admin/stock", { method: "POST" });
      const data = (await response.json()) as { seeded?: number; error?: string };

      if (!response.ok) {
        setState("error");
        setMessage(data.error ?? "Couldn't seed.");
        return;
      }

      setState("done");
      setMessage(`${data.seeded} variants synced.`);
      router.refresh();
    } catch {
      setState("error");
      setMessage("Network trouble.");
    }
  }

  return (
    <span className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={seed}
        disabled={state === "busy"}
        className="label border border-slate px-3 py-2 text-ash transition-colors hover:text-bone disabled:opacity-40"
      >
        {state === "busy" ? "Syncing…" : "Sync allocations"}
      </button>
      {message && (
        <span className={`label-sm ${state === "error" ? "text-ember" : "text-ok"}`}>
          {message}
        </span>
      )}
    </span>
  );
}
