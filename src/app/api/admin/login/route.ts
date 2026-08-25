import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminConfigured, checkPassword, issueToken } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

/**
 * Exchange the shared password for a signed session cookie.
 *
 * A fixed delay on failure. It doesn't make brute force impossible, but it
 * turns "a few thousand guesses a second" into "a few a second", which for a
 * single password guarding a 72-hour drop is the right amount of effort.
 */
export async function POST(request: Request) {
  if (!adminConfigured()) {
    return NextResponse.json(
      { error: "Admin isn't configured. Set ADMIN_PASSWORD." },
      { status: 503 },
    );
  }

  let body: { password?: unknown };
  try {
    body = (await request.json()) as { password?: unknown };
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";

  if (!checkPassword(password)) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });

  response.cookies.set(ADMIN_COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });

  return response;
}

/** Sign out. */
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
