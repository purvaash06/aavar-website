# AAVAR

> Becoming something.

D2C storefront for AAVAR — dark mythology made wearable. Built for the 72-hour launch of
**DROP 001 — ORIGIN**: ten designs, twenty-four units of each, and then it's gone.

```bash
npm install
npm run dev
```

Runs with no configuration — orders and stock fall back to an in-memory store so the whole
drop is browsable and buyable on a fresh clone.

**Read [HANDOVER.md](HANDOVER.md) before deploying.** It covers the Supabase and Razorpay
setup, the go-live checklist, how the money moves, and what is still placeholder.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind 4 · Supabase (Postgres) · Razorpay · Resend

## The one thing to know

The brand promises no artificial scarcity, so stock enforcement lives in Postgres — row
locks and all-or-nothing reservations — not in application code. A 24-unit run cannot
become 25 sold, no matter how many people click at once.

See the comment block at the top of [`supabase/schema.sql`](supabase/schema.sql).
