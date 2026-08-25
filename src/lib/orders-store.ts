import "server-only";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/supabase";
import type { Order, OrderStatus, PaymentStatus } from "@/lib/types";

/**
 * Orders.
 *
 * Postgres when configured, an in-memory map otherwise. Same shape from both,
 * so nothing above this layer knows or cares which is running.
 */

const globalRef = globalThis as unknown as {
  __aavarOrders?: Map<string, Order>;
  __aavarToken?: number;
};

function memOrders(): Map<string, Order> {
  globalRef.__aavarOrders ??= new Map();
  return globalRef.__aavarOrders;
}

/* ── Row mapping ──────────────────────────────────────────────────────────── */

type Row = Record<string, unknown>;

function toOrder(row: Row): Order {
  return {
    id: row.id as string,
    token: row.token as string,
    customer: {
      name: row.customer_name as string,
      phone: row.customer_phone as string,
      email: (row.customer_email as string) ?? undefined,
    },
    address: row.address as Order["address"],
    lines: row.lines as Order["lines"],
    subtotal: row.subtotal as number,
    shipping: row.shipping as number,
    discount: row.discount as number,
    total: row.total as number,
    paymentMode: row.payment_mode as Order["paymentMode"],
    amountDueNow: row.amount_due_now as number,
    amountOnDelivery: row.amount_on_delivery as number,
    paymentStatus: row.payment_status as PaymentStatus,
    status: row.status as OrderStatus,
    razorpayOrderId: (row.razorpay_order_id as string) ?? undefined,
    razorpayPaymentId: (row.razorpay_payment_id as string) ?? undefined,
    source: (row.source as string) ?? undefined,
    note: (row.note as string) ?? undefined,
    placedAt: Number(row.placed_at),
    updatedAt: Number(row.updated_at),
  };
}

function toRow(order: Order): Row {
  return {
    id: order.id,
    token: order.token,
    customer_name: order.customer.name,
    customer_phone: order.customer.phone,
    customer_email: order.customer.email ?? null,
    address: order.address,
    lines: order.lines,
    subtotal: order.subtotal,
    shipping: order.shipping,
    discount: order.discount,
    total: order.total,
    payment_mode: order.paymentMode,
    amount_due_now: order.amountDueNow,
    amount_on_delivery: order.amountOnDelivery,
    payment_status: order.paymentStatus,
    status: order.status,
    razorpay_order_id: order.razorpayOrderId ?? null,
    razorpay_payment_id: order.razorpayPaymentId ?? null,
    source: order.source ?? null,
    note: order.note ?? null,
    placed_at: order.placedAt,
    updated_at: order.updatedAt,
  };
}

/* ── Token ────────────────────────────────────────────────────────────────── */

/**
 * "AV-1042". Short enough to read down a phone line, and sequential so the
 * founder can tell at a glance whether an order is early or late in the drop.
 */
async function nextToken(): Promise<string> {
  const client = db();

  if (!client) {
    globalRef.__aavarToken = (globalRef.__aavarToken ?? 1000) + 1;
    return `AV-${globalRef.__aavarToken}`;
  }

  const { data, error } = await client.rpc("next_order_token");

  if (error || typeof data !== "number") {
    // A collision here would break the unique index and lose the order, so
    // fall back to something that cannot collide rather than guessing a number.
    console.error("[orders] token counter failed", error);
    return `AV-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  }

  return `AV-${data}`;
}

/* ── Writes ───────────────────────────────────────────────────────────────── */

export type NewOrder = Omit<Order, "id" | "token" | "placedAt" | "updatedAt">;

export async function createOrder(input: NewOrder): Promise<Order> {
  const now = Date.now();
  const order: Order = {
    ...input,
    // Razorpay caps `receipt` at 40 characters and a uuid is 36 — deliberately
    // just inside, so our id can be the receipt and the webhook can always find
    // the row even if the notes are dropped.
    id: randomUUID(),
    token: await nextToken(),
    placedAt: now,
    updatedAt: now,
  };

  const client = db();

  if (!client) {
    memOrders().set(order.id, order);
    return order;
  }

  const { error } = await client.from("orders").insert(toRow(order));
  if (error) {
    console.error("[orders] insert failed", error);
    throw new Error("Could not save the order.");
  }

  return order;
}

export async function updateOrder(
  id: string,
  patch: Partial<Omit<Order, "id" | "token" | "placedAt">>,
): Promise<Order | null> {
  const now = Date.now();
  const client = db();

  if (!client) {
    const existing = memOrders().get(id);
    if (!existing) return null;
    const next = { ...existing, ...patch, updatedAt: now } as Order;
    memOrders().set(id, next);
    return next;
  }

  const row: Row = { updated_at: now };
  if (patch.paymentStatus !== undefined) row.payment_status = patch.paymentStatus;
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.razorpayOrderId !== undefined) row.razorpay_order_id = patch.razorpayOrderId;
  if (patch.razorpayPaymentId !== undefined) row.razorpay_payment_id = patch.razorpayPaymentId;
  if (patch.note !== undefined) row.note = patch.note;

  const { data, error } = await client
    .from("orders")
    .update(row)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    console.error("[orders] update failed", id, error);
    return null;
  }

  return data ? toOrder(data) : null;
}

/* ── Reads ────────────────────────────────────────────────────────────────── */

export async function getOrder(id: string): Promise<Order | null> {
  const client = db();

  if (!client) return memOrders().get(id) ?? null;

  const { data, error } = await client.from("orders").select().eq("id", id).maybeSingle();
  if (error) {
    console.error("[orders] read failed", id, error);
    return null;
  }
  return data ? toOrder(data) : null;
}

/** The webhook knows only Razorpay's id. */
export async function getOrderByRazorpayId(razorpayOrderId: string): Promise<Order | null> {
  const client = db();

  if (!client) {
    for (const order of memOrders().values()) {
      if (order.razorpayOrderId === razorpayOrderId) return order;
    }
    return null;
  }

  const { data, error } = await client
    .from("orders")
    .select()
    .eq("razorpay_order_id", razorpayOrderId)
    .maybeSingle();

  if (error) {
    console.error("[orders] lookup by razorpay id failed", error);
    return null;
  }
  return data ? toOrder(data) : null;
}

export async function listOrders(limit = 200): Promise<Order[]> {
  const client = db();

  if (!client) {
    return [...memOrders().values()].sort((a, b) => b.placedAt - a.placedAt).slice(0, limit);
  }

  const { data, error } = await client
    .from("orders")
    .select()
    .order("placed_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[orders] list failed", error);
    return [];
  }

  return (data ?? []).map(toOrder);
}
