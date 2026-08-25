-- AAVAR — database schema.
--
-- Paste this whole file into the Supabase SQL editor and run it once. It is
-- idempotent: running it again after a code change is safe.
--
-- Conventions, held to everywhere:
--   * Money is integer rupees. No numerics, no floats. A rupee becomes a paise
--     exactly once, at the Razorpay boundary, in toPaise().
--   * Timestamps are epoch milliseconds (bigint), so a value round-trips
--     through JSON identically whether it came from Postgres or the in-memory
--     fallback store used when no credentials are configured.
--   * Row-level security is ON with no policies on every table. Nothing here is
--     reachable with the anon key. All access goes through the server with the
--     service-role key, which bypasses RLS by design, and that key is read only
--     in src/lib/supabase.ts, which is server-only.

-- ── variants ────────────────────────────────────────────────────────────────
-- One row per design per size. `id` is "slug:SIZE", matching variantId() in
-- src/lib/types.ts.
--
-- `allocated` is seeded from the catalogue and is the ceiling the brand
-- publicly promises. `sold` only ever moves on confirmed payment.
-- Availability is allocated - sold - (live holds), computed, never stored.
create table if not exists variants (
  id         text primary key,
  slug       text    not null,
  size       text    not null,
  allocated  integer not null check (allocated >= 0),
  sold       integer not null default 0 check (sold >= 0),
  updated_at bigint  not null,
  constraint variants_not_oversold check (sold <= allocated)
);

create index if not exists variants_slug_idx on variants (slug);

-- ── holds ───────────────────────────────────────────────────────────────────
-- Stock reserved by someone currently in checkout. A hold is the difference
-- between "24 available" and "24 available, but three are in someone's payment
-- sheet right now".
--
-- Rows are deleted on commit, on release, and on expiry. This table should stay
-- small; if it does not, the sweep is not running.
create table if not exists holds (
  id         bigserial primary key,
  order_id   text    not null,
  variant_id text    not null references variants (id) on delete cascade,
  quantity   integer not null check (quantity > 0),
  expires_at bigint  not null,
  created_at bigint  not null
);

create index if not exists holds_variant_idx on holds (variant_id);
create index if not exists holds_order_idx   on holds (order_id);
create index if not exists holds_expiry_idx  on holds (expires_at);

-- ── orders ──────────────────────────────────────────────────────────────────
create table if not exists orders (
  id                  text primary key,
  token               text    not null unique,

  customer_name       text    not null,
  customer_phone      text    not null,
  customer_email      text,
  address             jsonb   not null,
  lines               jsonb   not null,

  subtotal            integer not null,
  shipping            integer not null default 0,
  discount            integer not null default 0,
  total               integer not null,

  payment_mode        text    not null
                        check (payment_mode in ('prepaid','cod')),
  -- Collected through Razorpay now: the full total, or the COD advance.
  amount_due_now      integer not null,
  -- Collected by the courier. Zero for prepaid.
  amount_on_delivery  integer not null default 0,

  payment_status      text    not null default 'pending'
                        check (payment_status in ('pending','paid','failed','refunded')),
  razorpay_order_id   text,
  razorpay_payment_id text,

  status              text    not null
                        check (status in ('awaiting_payment','confirmed','in_production',
                                          'dispatched','delivered','cancelled','rto')),

  -- Where this order's stock sits. Drives commit idempotency; see commit_stock.
  stock_state         text    not null default 'held'
                        check (stock_state in ('held','committed','released','oversold')),

  source              text,
  note                text,
  placed_at           bigint  not null,
  updated_at          bigint  not null
);

create index if not exists orders_placed_at_idx on orders (placed_at desc);

-- The payment webhook arrives knowing only Razorpay's own order id. Without
-- this index that lookup is a sequential scan on every single payment.
create unique index if not exists orders_razorpay_order_idx
  on orders (razorpay_order_id)
  where razorpay_order_id is not null;

-- ── waitlist ────────────────────────────────────────────────────────────────
-- Day 2 of the launch plan. Deduplicated on whichever contact detail was given.
create table if not exists waitlist (
  id         text primary key,
  name       text,
  email      text,
  phone      text,
  size       text,
  source     text,
  created_at bigint not null
);

create unique index if not exists waitlist_email_idx on waitlist (lower(email)) where email is not null;
create unique index if not exists waitlist_phone_idx on waitlist (phone) where phone is not null;

-- ── counters ────────────────────────────────────────────────────────────────
-- The order number the customer and the founder both quote. It must be unique
-- across every serverless instance at once, so it comes from the database
-- rather than a variable — two lambdas incrementing their own copy would both
-- hand out "AV-1042".
create table if not exists counters (
  id    text primary key,
  value integer not null
);

insert into counters (id, value) values ('order_token', 1000)
on conflict (id) do nothing;

create or replace function next_order_token() returns integer
language sql volatile as $$
  update counters set value = value + 1 where id = 'order_token' returning value;
$$;

-- ════════════════════════════════════════════════════════════════════════════
-- Stock movement
--
-- All of it lives in the database, in functions, on purpose. The application
-- runs on serverless instances that do not share memory and cannot coordinate
-- with each other; the only thing they share is this Postgres. A check-then-act
-- written in TypeScript ("read available, if enough then write") has a window
-- between the read and the write, and during a launch push — which is precisely
-- when many people buy the same last size within the same second — that window
-- is where a 24-unit run quietly becomes 26 sold.
--
-- The brand promises "no artificial scarcity". Overselling is the same promise
-- broken from the other direction: it makes the counter a lie and it means
-- cancelling on a customer who paid.
-- ════════════════════════════════════════════════════════════════════════════

-- ── sweep_holds ─────────────────────────────────────────────────────────────
-- Expired holds return to the pool. Called opportunistically before every read
-- and every reservation rather than on a cron, so a fresh deploy with no
-- scheduler configured still behaves correctly.
create or replace function sweep_holds() returns integer
language plpgsql volatile as $$
declare
  removed integer;
begin
  delete from holds
   where expires_at < (extract(epoch from now()) * 1000)::bigint;
  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- ── stock_snapshot ──────────────────────────────────────────────────────────
-- Availability for every variant, in one round trip. The storefront renders
-- server-side from this, so SOLD OUT is accurate at paint rather than after a
-- client fetch.
create or replace function stock_snapshot()
returns table (
  id        text,
  slug      text,
  size      text,
  allocated integer,
  sold      integer,
  held      integer,
  available integer
)
language plpgsql volatile as $$
begin
  perform sweep_holds();

  return query
  select v.id,
         v.slug,
         v.size,
         v.allocated,
         v.sold,
         coalesce(h.qty, 0)::integer as held,
         greatest(v.allocated - v.sold - coalesce(h.qty, 0), 0)::integer as available
    from variants v
    left join (
      select variant_id, sum(quantity)::integer as qty
        from holds
       group by variant_id
    ) h on h.variant_id = v.id;
end;
$$;

-- ── reserve_stock ───────────────────────────────────────────────────────────
-- All-or-nothing reservation for one order.
--
-- p_lines is [{"variant_id": "origin:M", "quantity": 1}, ...].
--
-- Returns NULL on success, or the variant_id of the first line that could not
-- be satisfied. Because the whole body is one transaction, raising on a
-- shortfall would also roll back the holds already inserted for earlier lines —
-- which is exactly what we want, so the failure path uses an explicit rollback
-- via exception and reports the offending variant.
--
-- Two details that matter:
--
--   * Lines are locked in sorted order. Two customers buying {origin:M, veil:L}
--     and {veil:L, origin:M} at the same instant would deadlock if each locked
--     in its own order; sorting gives every caller the same sequence.
--   * `FOR UPDATE` on the variant row is what serialises concurrent callers.
--     The holds sum is read *after* the lock is taken, so it cannot be stale.
create or replace function reserve_stock(
  p_order_id   text,
  p_lines      jsonb,
  p_expires_at bigint
) returns text
language plpgsql volatile as $$
declare
  line       record;
  v_row      variants%rowtype;
  v_held     integer;
  v_free     integer;
  v_now      bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  perform sweep_holds();

  for line in
    select (e ->> 'variant_id') as variant_id,
           (e ->> 'quantity')::integer as quantity
      from jsonb_array_elements(p_lines) e
     order by 1                 -- deterministic lock order; see above
  loop
    select * into v_row from variants where id = line.variant_id for update;

    if not found then
      return line.variant_id;   -- unknown variant; caller reports it
    end if;

    select coalesce(sum(quantity), 0) into v_held
      from holds
     where variant_id = line.variant_id;

    v_free := v_row.allocated - v_row.sold - v_held;

    if v_free < line.quantity then
      -- Roll back every hold inserted so far in this transaction.
      raise exception using
        errcode = 'P0001',
        message = line.variant_id;
    end if;

    insert into holds (order_id, variant_id, quantity, expires_at, created_at)
    values (p_order_id, line.variant_id, line.quantity, p_expires_at, v_now);
  end loop;

  return null;

exception
  when sqlstate 'P0001' then
    return sqlerrm;             -- the variant_id that ran out
end;
$$;

-- ── commit_stock ────────────────────────────────────────────────────────────
-- Payment confirmed: holds become sales.
--
-- Idempotent, because Razorpay delivers webhooks more than once and a retry
-- must not sell the same unit twice.
--
-- The awkward case is a payment that lands *after* the hold expired — a slow
-- UPI redirect, a bank that took twenty minutes. The units may have been resold
-- in the meantime. Rather than silently overselling or silently refunding, the
-- order is marked 'oversold' and surfaced on the admin board, because that is a
-- human decision: refund, or make the extra unit.
create or replace function commit_stock(p_order_id text) returns text
language plpgsql volatile as $$
declare
  state    text;
  line     record;
  v_row    variants%rowtype;
  v_now    bigint := (extract(epoch from now()) * 1000)::bigint;
  n_holds  integer;
begin
  select stock_state into state from orders where id = p_order_id for update;

  if not found then
    return 'unknown_order';
  end if;

  if state = 'committed' then
    return 'already';
  end if;

  select count(*) into n_holds from holds where order_id = p_order_id;

  if n_holds > 0 then
    -- The normal path: convert this order's own holds.
    for line in
      select variant_id, quantity from holds where order_id = p_order_id order by variant_id
    loop
      update variants
         set sold = sold + line.quantity,
             updated_at = v_now
       where id = line.variant_id;
    end loop;

    delete from holds where order_id = p_order_id;
    update orders set stock_state = 'committed', updated_at = v_now where id = p_order_id;
    return 'committed';
  end if;

  -- Holds expired before the payment landed. Re-acquire against real stock.
  for line in
    select (e ->> 'variant_id') as variant_id,
           (e ->> 'quantity')::integer as quantity
      from orders o, jsonb_array_elements(o.lines) e
     where o.id = p_order_id
     order by 1
  loop
    select * into v_row from variants where id = line.variant_id for update;

    if not found or (v_row.allocated - v_row.sold) < line.quantity then
      update orders set stock_state = 'oversold', updated_at = v_now where id = p_order_id;
      return 'oversold';
    end if;
  end loop;

  for line in
    select (e ->> 'variant_id') as variant_id,
           (e ->> 'quantity')::integer as quantity
      from orders o, jsonb_array_elements(o.lines) e
     where o.id = p_order_id
     order by 1
  loop
    update variants
       set sold = sold + line.quantity, updated_at = v_now
     where id = line.variant_id;
  end loop;

  update orders set stock_state = 'committed', updated_at = v_now where id = p_order_id;
  return 'committed';
end;
$$;

-- ── release_stock ───────────────────────────────────────────────────────────
-- Payment abandoned or failed: hand the units straight back rather than waiting
-- for the hold to time out. During a 24-unit drop, fifteen minutes of a
-- phantom-held last size is a real lost sale.
create or replace function release_stock(p_order_id text) returns text
language plpgsql volatile as $$
declare
  state text;
  v_now bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  select stock_state into state from orders where id = p_order_id for update;

  if found and state = 'committed' then
    return 'already_committed';   -- never claw back a paid order
  end if;

  delete from holds where order_id = p_order_id;

  if found then
    update orders set stock_state = 'released', updated_at = v_now where id = p_order_id;
  end if;

  return 'released';
end;
$$;

-- ── restock ─────────────────────────────────────────────────────────────────
-- Admin correction: change the allocation for a variant. Used when the supplier
-- confirms they can cut more of a WINNER, per the post-launch decision system.
create or replace function set_allocation(p_variant_id text, p_allocated integer)
returns integer
language plpgsql volatile as $$
declare
  v_sold integer;
  v_now  bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  select sold into v_sold from variants where id = p_variant_id for update;
  if not found then
    return -1;
  end if;
  -- Never allow an allocation below what has already been paid for.
  if p_allocated < v_sold then
    return v_sold;
  end if;
  update variants set allocated = p_allocated, updated_at = v_now where id = p_variant_id;
  return p_allocated;
end;
$$;

-- ── access ──────────────────────────────────────────────────────────────────
alter table variants enable row level security;
alter table holds    enable row level security;
alter table orders   enable row level security;
alter table waitlist enable row level security;
alter table counters enable row level security;
