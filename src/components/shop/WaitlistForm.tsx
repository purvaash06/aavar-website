"use client";

import { useState } from "react";
import { SIZES } from "@/lib/types";
import { trackWaitlist } from "@/lib/track";

/**
 * EARLY ACCESS capture.
 *
 * Asks for as little as possible — one contact field is enough to be on the
 * list. The size selector is optional and is the single most useful thing on
 * the form: it is real sizing data for DROP 002's allocation curve, gathered
 * before any inventory is committed.
 */

type Props = {
  source: string;
  /** Footer variant: single row, no heading, no size picker. */
  compact?: boolean;
};

export function WaitlistForm({ source, compact }: Props) {
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [size, setSize] = useState<string>("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (state === "sending") return;

    const value = contact.trim();
    if (!value) {
      setState("error");
      setMessage("Enter an email or mobile number.");
      return;
    }

    setState("sending");
    setMessage("");

    // One field takes either. Deciding which on the client keeps the input to
    // a single box, which measurably converts better than two.
    const looksLikeEmail = value.includes("@");
    const digits = value.replace(/\D/g, "");

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: looksLikeEmail ? value : undefined,
          phone: looksLikeEmail ? undefined : digits,
          size: size || undefined,
          source,
        }),
      });

      const data = (await response.json()) as { error?: string; alreadyIn?: boolean };

      if (!response.ok) {
        setState("error");
        setMessage(data.error ?? "That didn't go through. Try again?");
        return;
      }

      trackWaitlist(source);
      setState("done");
      setMessage(data.alreadyIn ? "You're already on the list." : "You're on the list.");
    } catch {
      setState("error");
      setMessage("Network trouble. Try again in a moment.");
    }
  }

  if (state === "done") {
    return (
      <div className="panel flex items-center gap-4 p-6" role="status">
        <svg viewBox="0 0 100 112" className="h-9 w-auto shrink-0 text-noor" fill="none" aria-hidden="true">
          <path
            d="M50 38C51.1 51.4 57.6 58 71 59C57.6 60 51.1 66.6 50 80C48.9 66.6 42.4 60 29 59C42.4 58 48.9 51.4 50 38Z"
            fill="currentColor"
          />
        </svg>
        <div>
          <p className="label text-noor">{message}</p>
          <p className="mt-2 text-sm text-ash">
            We&rsquo;ll send the link before DROP 001 goes public.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? "" : "panel p-6 md:p-8"} noValidate>
      {!compact && (
        <>
          <label htmlFor={`wl-name-${source}`} className="label-sm block text-ash">
            Name <span className="text-ash/60">(optional)</span>
          </label>
          <input
            id={`wl-name-${source}`}
            className="field mt-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={80}
          />
        </>
      )}

      <label
        htmlFor={`wl-contact-${source}`}
        className={`label-sm block text-ash ${compact ? "" : "mt-5"}`}
      >
        Email or mobile
      </label>
      <div className={compact ? "mt-2 flex flex-col gap-2 sm:flex-row" : "mt-2"}>
        <input
          id={`wl-contact-${source}`}
          className="field"
          value={contact}
          onChange={(e) => {
            setContact(e.target.value);
            if (state === "error") setState("idle");
          }}
          placeholder="you@email.com or 98765 43210"
          inputMode="text"
          autoComplete="email"
          aria-invalid={state === "error"}
          aria-describedby={message ? `wl-msg-${source}` : undefined}
          required
        />
        {compact && (
          <button type="submit" className="btn btn-noor shrink-0" disabled={state === "sending"}>
            {state === "sending" ? "…" : "Join"}
          </button>
        )}
      </div>

      {!compact && (
        <>
          <fieldset className="mt-6">
            <legend className="label-sm text-ash">
              Your size <span className="text-ash/60">(optional — helps us cut the right run)</span>
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize((cur) => (cur === s ? "" : s))}
                  aria-pressed={size === s}
                  className={`label num border px-4 py-2.5 transition-colors ${
                    size === s
                      ? "border-noor bg-noor text-void"
                      : "border-slate text-ash hover:border-bone hover:text-bone"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            className="btn btn-noor mt-7 w-full"
            disabled={state === "sending"}
          >
            {state === "sending" ? "Adding you…" : "Get early access"}
          </button>
        </>
      )}

      {message && (
        <p
          id={`wl-msg-${source}`}
          role="alert"
          className="label-sm mt-3 text-ember"
        >
          {message}
        </p>
      )}

      {!compact && (
        <p className="mt-4 text-xs leading-relaxed text-ash">
          One message when the drop opens. No newsletters, no resale of your details.
        </p>
      )}
    </form>
  );
}
