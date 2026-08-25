import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/supabase";
import type { WaitlistEntry } from "@/lib/types";

/**
 * EARLY ACCESS — day 2 of the launch plan.
 *
 * The waitlist is the first pool of buyers and, unglamorously, the most
 * valuable artefact of the whole 72 hours: it is the only asset that survives
 * a bad drop. Deduplicated on email and phone so a person who registers from
 * Instagram and again from the site counts once.
 */

const globalRef = globalThis as unknown as { __aavarWaitlist?: Map<string, WaitlistEntry> };

function mem(): Map<string, WaitlistEntry> {
  globalRef.__aavarWaitlist ??= new Map();
  return globalRef.__aavarWaitlist;
}

const key = (e: { email?: string; phone?: string }) =>
  (e.email?.toLowerCase() ?? "") + "|" + (e.phone ?? "");

export async function joinWaitlist(
  input: Omit<WaitlistEntry, "id" | "createdAt">,
): Promise<{ ok: true; alreadyIn: boolean } | { ok: false; error: string }> {
  if (!input.email && !input.phone) {
    return { ok: false, error: "We need an email or a mobile number." };
  }

  const entry: WaitlistEntry = { ...input, id: randomUUID(), createdAt: Date.now() };
  const client = db();

  if (!client) {
    const k = key(entry);
    const already = mem().has(k);
    if (!already) mem().set(k, entry);
    return { ok: true, alreadyIn: already };
  }

  const { error } = await client.from("waitlist").insert({
    id: entry.id,
    name: entry.name ?? null,
    email: entry.email ?? null,
    phone: entry.phone ?? null,
    size: entry.size ?? null,
    source: entry.source ?? null,
    created_at: entry.createdAt,
  });

  // 23505 is a unique violation — they are already registered, which is a
  // success from the customer's point of view and should never show an error.
  if (error && error.code === "23505") return { ok: true, alreadyIn: true };

  if (error) {
    console.error("[waitlist] insert failed", error);
    return { ok: false, error: "We couldn't add you just now. Please try again." };
  }

  return { ok: true, alreadyIn: false };
}

export async function listWaitlist(limit = 1000): Promise<WaitlistEntry[]> {
  const client = db();

  if (!client) {
    return [...mem().values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
  }

  const { data, error } = await client
    .from("waitlist")
    .select()
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[waitlist] list failed", error);
    return [];
  }

  return (data ?? []).map((r) => ({
    id: r.id as string,
    name: (r.name as string) ?? undefined,
    email: (r.email as string) ?? undefined,
    phone: (r.phone as string) ?? undefined,
    size: (r.size as WaitlistEntry["size"]) ?? undefined,
    source: (r.source as string) ?? undefined,
    createdAt: Number(r.created_at),
  }));
}

export async function waitlistCount(): Promise<number> {
  const client = db();
  if (!client) return mem().size;

  const { count, error } = await client
    .from("waitlist")
    .select("*", { count: "exact", head: true });

  if (error) {
    console.error("[waitlist] count failed", error);
    return 0;
  }
  return count ?? 0;
}
