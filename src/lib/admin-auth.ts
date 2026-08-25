import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

/**
 * Admin access.
 *
 * A single shared password, exchanged for a signed, httpOnly cookie. There is
 * one operator and the drop lasts 72 hours; a user table, password reset flow
 * and session store would be more code to get wrong than the thing it protects.
 *
 * What this deliberately does have:
 *   - the password never leaves the server, and never lands in a cookie
 *   - the cookie is an HMAC over an expiry, so it can't be forged or extended
 *   - constant-time comparison on both the password and the signature
 *   - admin is unreachable at all if ADMIN_PASSWORD is unset, rather than
 *     defaulting to something guessable
 */

export const ADMIN_COOKIE = "aavar_admin";
const TTL_MS = 12 * 60 * 60 * 1000;

const secret = () =>
  process.env.ADMIN_SESSION_SECRET ?? process.env.ADMIN_PASSWORD ?? "";

export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function checkPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return safeEqual(candidate, expected);
}

/** "<expiry>.<hmac>" — self-contained, so no server-side session store. */
export function issueToken(): string {
  const expiry = String(Date.now() + TTL_MS);
  const mac = crypto.createHmac("sha256", secret()).update(expiry).digest("hex");
  return `${expiry}.${mac}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token || !secret()) return false;

  const [expiry, mac] = token.split(".");
  if (!expiry || !mac) return false;

  const expected = crypto.createHmac("sha256", secret()).update(expiry).digest("hex");
  if (!safeEqual(mac, expected)) return false;

  return Number(expiry) > Date.now();
}

/** For server components — the proxy already gated the route, this is defence in depth. */
export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifyToken(jar.get(ADMIN_COOKIE)?.value);
}
