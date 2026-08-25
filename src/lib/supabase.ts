import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client.
 *
 * `import "server-only"` makes the build fail loudly if this file is ever
 * pulled into a client component. That guard matters more than usual here: the
 * service-role key bypasses row-level security entirely, so shipping it to a
 * browser would hand every visitor the order book and the customer list.
 *
 * Returns null when the environment isn't configured, and every caller falls
 * back to an in-memory store. That is what keeps `npm run dev` working on a
 * fresh clone with no credentials — the site runs, the drop is buyable end to
 * end, it just forgets everything when the process restarts.
 */

let cached: SupabaseClient | null | undefined;

export function db(): SupabaseClient | null {
  if (cached !== undefined) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    cached = null;
    return cached;
  }

  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

/** True when orders and stock will actually survive a restart. */
export const isPersistent = () => db() !== null;
