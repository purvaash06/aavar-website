import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin-auth";

/**
 * Gate /admin before a page renders.
 *
 * The signature check here is a duplicate of verifyToken() in admin-auth.ts,
 * inlined with WebCrypto because this runs on the Edge runtime where
 * `node:crypto` isn't available. The two must stay in sync — the format is
 * "<expiry>.<hmac-sha256(expiry)>".
 *
 * Every admin page also calls isAdmin() itself. This layer exists so an
 * unauthenticated request never reaches a component that queries the order
 * book at all.
 */

export const config = {
  matcher: ["/admin/:path*"],
};

async function verify(token: string | undefined, secret: string): Promise<boolean> {
  if (!token || !secret) return false;

  const [expiry, mac] = token.split(".");
  if (!expiry || !mac) return false;
  if (Number(expiry) <= Date.now()) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(expiry));
  const expected = [...new Uint8Array(signature)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (expected.length !== mac.length) return false;

  // Constant-time compare. Not strictly required for a MAC an attacker cannot
  // iterate on quickly, but it costs nothing.
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ mac.charCodeAt(i);
  }
  return diff === 0;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") return NextResponse.next();

  const secret = process.env.ADMIN_SESSION_SECRET ?? process.env.ADMIN_PASSWORD ?? "";
  const ok = await verify(request.cookies.get(ADMIN_COOKIE)?.value, secret);

  if (ok) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}
