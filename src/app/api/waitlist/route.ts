import { NextResponse } from "next/server";
import { joinWaitlist } from "@/lib/waitlist-store";
import { sendWaitlistWelcome } from "@/lib/email";
import { SIZES, type Size } from "@/lib/types";

export const dynamic = "force-dynamic";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Indian mobile numbers start 6–9 and are ten digits. */
const MOBILE = /^[6-9]\d{9}$/;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : undefined;
  const rawEmail = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rawPhone = typeof body.phone === "string" ? body.phone.replace(/\D/g, "").slice(-10) : "";
  const size = SIZES.includes(body.size as Size) ? (body.size as Size) : undefined;
  const source = typeof body.source === "string" ? body.source.slice(0, 40) : "site";

  const email = rawEmail && EMAIL.test(rawEmail) ? rawEmail : undefined;
  const phone = rawPhone && MOBILE.test(rawPhone) ? rawPhone : undefined;

  if (!email && !phone) {
    return NextResponse.json(
      {
        error: rawEmail
          ? "That email address doesn't look right."
          : rawPhone
            ? "That mobile number doesn't look right."
            : "Enter an email or mobile number.",
      },
      { status: 400 },
    );
  }

  const result = await joinWaitlist({ name, email, phone, size, source });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  // Only on the first registration — a welcome email every time someone
  // re-submits the form reads as spam.
  if (email && !result.alreadyIn) {
    await sendWaitlistWelcome(email, name);
  }

  return NextResponse.json({ ok: true, alreadyIn: result.alreadyIn });
}
