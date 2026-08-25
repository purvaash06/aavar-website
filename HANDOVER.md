# AAVAR — handover

D2C storefront for AAVAR, built for the 72-hour launch plan. Next.js 16 · Tailwind 4 ·
Supabase · Razorpay · Resend.

```bash
npm install
npm run dev      # works with no configuration at all — see "In-memory mode"
```

---

## What this is built around

The launch plan promises **"no artificial scarcity"**: ten designs, twenty-four units of
each, and when the allocation is claimed the design retires. That promise is the spine of
the codebase, not a marketing line on the homepage.

It means SOLD OUT has to be *true*, in both directions:

- The counter can't overstate scarcity (no fake "3 left" on an untouched design).
- The store can't oversell — taking money for a 25th unit of a 24-unit run means
  cancelling on a customer who paid, on day one, in public.

So stock is enforced in the **database**, in Postgres functions with row locks, not in
TypeScript. Every serverless instance shares nothing except that database; a
read-then-write in application code has a window between the read and the write, and a
launch push is precisely when many people buy the same last size in the same second.

See the long comment block in [`supabase/schema.sql`](supabase/schema.sql).

**Verified:** 12 simultaneous checkouts against a 1-unit variant → exactly one HTTP 200,
eleven 409s, one order token issued, stock 1 → 0.

---

## In-memory mode

With no environment variables, the whole site runs: browse, add to bag, check out, hold
stock, place an order, see it in `/admin`. Orders and stock live in memory, so they reset
when the server restarts and are not shared between instances.

This is for development and demos. `/admin` shows a red banner while it's active. Do not
take real money in this mode.

---

## Going live — in order

### 1. Database

1. Create a Supabase project.
2. Paste all of [`supabase/schema.sql`](supabase/schema.sql) into the SQL editor and run
   it. It's idempotent.
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Open `/admin` → **Sync allocations**. This creates the variant rows from the
   catalogue. Re-run it after any catalogue change.

`SUPABASE_SERVICE_ROLE_KEY` bypasses row-level security entirely. Every table has RLS on
with no policies, so nothing is reachable with the anon key — all access goes through the
server. That key is read in exactly one file, `src/lib/supabase.ts`, which is
`server-only`.

### 2. Payments

1. Razorpay dashboard → API Keys. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and
   `NEXT_PUBLIC_RAZORPAY_KEY_ID` (same value as the key id).
2. Settings → Webhooks → add `https://<your-domain>/api/webhooks/razorpay`
3. Subscribe to **`payment.captured`**, **`payment.failed`**, **`order.paid`**.
4. Set `RAZORPAY_WEBHOOK_SECRET` to the same secret.

**The webhook is what confirms payment.** Without it, paid orders sit on "confirming"
forever and stock is never committed. Nothing else in the codebase may mark an order paid.

Razorpay's merchant review checks that your live site has reachable shipping, refund,
privacy, terms and contact pages with real business details. Those exist at
`/policies/*` and `/contact` — but they render the placeholders in
`src/lib/brand.ts`. **Replace them before applying**, or the application gets held up.

### 3. Everything else

| Variable | Effect if unset |
|---|---|
| `ADMIN_PASSWORD` | `/admin` is unreachable |
| `RESEND_API_KEY` | Order and waitlist emails are silently skipped |
| `NEXT_PUBLIC_META_PIXEL_ID` | No pixel loads; Day 3 ad campaigns have no conversion signal |
| `NEXT_PUBLIC_GA_ID` | No analytics |
| `NEXT_PUBLIC_SITE_URL` | Canonicals, sitemap and email links point at `aavar.in` |

Full list with comments in [`.env.example`](.env.example).

---

## Before you take a single real order

- [ ] Replace `legalName`, `address`, `gstin`, `email`, `whatsapp`, `instagram` in
      `src/lib/brand.ts`. These render verbatim on the policy pages.
- [ ] Decide the tagline. The plan PDF says *"The Art of Becoming"*; the brand board says
      *"BECOMING SOMETHING."* Currently the board's version. One line in `brand.ts`.
- [ ] Replace the ten placeholder products in `src/data/catalogue.ts` with the real
      collection — names, prices, fabrics, size curves.
- [ ] Replace the placeholder size charts in `src/components/shop/SizeChart.tsx` with your
      supplier's tech pack. **A wrong size chart is worse than no size chart** — it turns
      into paid-for exchanges on both shipping legs.
- [ ] Replace `ProductArt` with real photography (see below).
- [ ] Have a lawyer read `src/data/policies.ts`. It is written to be honest and specific,
      but it is not legal advice.
- [ ] Send a Razorpay test payment end to end and confirm the order flips to *confirmed*
      on the tracker without a refresh.
- [ ] Re-run the concurrency check against Postgres, not just the in-memory store.

---

## Replacing the placeholder imagery

There are no photographs, so each design gets a generated plate built from the mark's own
geometry — the veil, the ascension triangle, the star, the spark — chosen by which of the
five journey stages the piece belongs to. It makes the storefront demonstrable to creators
and an investor before samples exist.

To swap in real shots: replace the body of
[`src/components/brand/ProductArt.tsx`](src/components/brand/ProductArt.tsx) with an
`<Image>`. Every caller already passes the product and an aspect ratio, so no other file
changes.

---

## How the money moves

```
Customer submits checkout
  → server re-prices the bag from the catalogue      (client's numbers discarded)
  → order row written as awaiting_payment            (before any money or stock moves)
  → reserve_stock() holds the units, all-or-nothing  (15-minute expiry)
  → Razorpay order created for the amount due NOW
        prepaid → the full total
        COD     → the ₹199 advance only
  → customer pays
  → webhook: commit_stock() turns holds into sales, order → confirmed, email sent
```

Failure paths, all deliberate:

- **Stock ran out mid-cart** → 409 naming the exact piece and size, order cancelled, hold
  released.
- **Customer dismissed the payment sheet** → stock handed back immediately rather than
  waiting out the 15 minutes.
- **Gateway script blocked** (ad blocker, corporate network) → hold released, and the
  customer is told to disable the blocker or message on WhatsApp.
- **Payment landed after the hold expired** → order marked `oversold` and flagged in
  `/admin`. Deliberately *not* auto-refunded: that's a human call — refund, or cut one
  more.
- **Webhook arrives twice** → `commit_stock` is idempotent; the replay is a no-op.

### COD

COD is 40–60% of Indian apparel orders, so refusing it costs real conversion. It also
carries a 20–30% RTO rate, and an RTO on a private-label order costs the forward leg, the
return leg and the unit — most of the margin on a ₹1,499 tee.

The ₹199 advance is the compromise: collected through the same Razorpay flow, **deducted
from** what the courier collects, not added on top. Tune `commerce.cod` in `brand.ts`.

---

## Day one without a payment gateway

Razorpay KYC will not be approved on the day you incorporate. With no keys set, checkout
still creates real orders and holds real stock, and marks them unpaid. The confirmation
page tells the customer to pay over WhatsApp; you press **Mark paid** in `/admin`, which
runs the same `commitStock()` the webhook does. The launch does not have to wait.

---

## Where things are

```
src/lib/brand.ts              All copy, contact details, commerce config. Start here.
src/data/catalogue.ts         The 10 designs. Asserts 10 × 24 at build time.
src/data/policies.ts          Shipping / returns / privacy / terms.
supabase/schema.sql           Tables + the stock functions. Read the comments.
src/lib/stock-store.ts        Postgres and in-memory stock, one interface.
src/app/api/checkout/         Order creation, re-pricing, reservation.
src/app/api/webhooks/         The only thing that may mark an order paid.
src/components/brand/Logo.tsx The mark, wordmark and lockup as geometry.
src/app/admin/                Order board, stock grid, waitlist, KPI strip.
```

The admin KPI strip is measured against the plan's own targets (20–35 orders, ₹1,499 ASP),
and the product table classifies each design **WINNER / POTENTIAL / LOSER** by sell-through
— the input to the post-launch decision system.

---

## Known gaps

- **No courier integration.** Shiprocket/Delhivery is manual for now — dispatch is a status
  change in `/admin`, and there is no tracking-number field. Fine for 240 units, not for
  2,400.
- **No automatic hold sweep.** Expired holds are cleared opportunistically on every read
  and reservation. That is correct but does nothing while traffic is zero. Add a cron
  calling `sweep_holds()` if that becomes a problem.
- **Concurrency verified on the in-memory path only.** The Postgres path uses `FOR UPDATE`
  row locks and is strictly stronger, but re-run the check once the database is connected.
- **Visual QA was partly automated.** Screenshot tooling failed throughout the build
  session, so layout was verified by DOM measurement (horizontal-overflow checks at 375px
  across every page) rather than by eye. Look at it on a real phone before launch.
- **Waitlist dedupe is per-channel.** Someone who registers with an email and later with a
  phone number counts twice.
