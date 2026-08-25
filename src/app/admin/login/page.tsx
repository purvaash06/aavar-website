"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AavarMark } from "@/components/brand/Logo";

/* Metadata can't be exported from a client component; robots.ts already
 * disallows /admin, and the proxy redirects unauthenticated requests. */

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error ?? "Wrong password.");
        setBusy(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Network trouble.");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <form onSubmit={submit} className="panel w-full max-w-sm p-8">
        <AavarMark size={44} luminous />
        <h1 className="label mt-7 text-bone">Operations</h1>

        <label htmlFor="admin-pw" className="label-sm mt-7 block text-ash">
          Password
        </label>
        <input
          id="admin-pw"
          type="password"
          className="field mt-2"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          autoFocus
          required
        />

        <button type="submit" className="btn btn-noor mt-6 w-full" disabled={busy}>
          {busy ? "Checking…" : "Enter"}
        </button>

        {error && (
          <p role="alert" className="label-sm mt-4 text-ember">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
