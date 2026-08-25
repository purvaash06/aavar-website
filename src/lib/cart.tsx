"use client";

import { useCallback, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { getProduct } from "@/data/catalogue";
import type { CartLine, Size } from "@/lib/types";

/**
 * The bag.
 *
 * Held in a module-level store rather than component state and read through
 * `useSyncExternalStore`. localStorage *is* an external store, and this is the
 * hook built for exactly that: it gives a stable server snapshot (an empty bag)
 * for SSR and hydration, then swaps to the real one, with no effect writing
 * state on mount and no cascade of renders.
 *
 * It holds slugs, sizes and quantities — never prices. The displayed subtotal
 * is computed from the catalogue bundled with the page; the *charged* subtotal
 * is computed again on the server at checkout, and the server wins.
 *
 * Deliberately not a database cart. A three-day drop does not need cross-device
 * bag sync, and a persisted server cart would hold stock nobody paid for.
 */

const STORAGE_KEY = "aavar.bag.v1";
const MAX_PER_LINE = 4;

type State = {
  lines: readonly CartLine[];
  /** Whether localStorage has been read. Guards the hydration mismatch. */
  ready: boolean;
  isOpen: boolean;
};

/**
 * The snapshot handed to React during SSR and the hydration pass. Must be a
 * stable reference — returning a fresh object here makes React loop forever.
 */
const SERVER_STATE: State = { lines: [], ready: false, isOpen: false };

/** Survives hot reload in dev, so editing a file doesn't empty an open bag. */
const globalRef = globalThis as unknown as { __aavarCart?: State };

let state: State = globalRef.__aavarCart ?? SERVER_STATE;
const listeners = new Set<() => void>();

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  globalRef.__aavarCart = state;
  for (const listener of listeners) listener();
}

function readStorage(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Drop anything that no longer exists. The catalogue changes between drops
    // and a stale bag should quietly shrink, not throw.
    return parsed.flatMap((line): CartLine[] => {
      if (typeof line !== "object" || line === null) return [];
      const { slug, size, quantity } = line as Record<string, unknown>;
      if (typeof slug !== "string" || !getProduct(slug)) return [];
      if (typeof size !== "string") return [];
      const qty = Math.min(Math.max(Math.floor(Number(quantity)) || 1, 1), MAX_PER_LINE);
      return [{ slug, size: size as Size, quantity: qty }];
    });
  } catch {
    return [];
  }
}

function writeStorage(lines: readonly CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    /* Private mode, or the quota is full. The bag still works this session. */
  }
}

function commit(lines: readonly CartLine[], extra?: Partial<State>) {
  writeStorage(lines);
  setState({ lines, ...extra });
}

/**
 * Subscribe, and hydrate from localStorage on the first subscription.
 *
 * Hydrating here rather than in an effect is what keeps this out of React's
 * render cycle: `subscribe` runs after commit, and notifying listeners is the
 * store's own mechanism for "the external source changed" — which is precisely
 * what has happened.
 */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (!state.ready) {
    setState({ lines: readStorage(), ready: true });
  }

  const onStorage = (event: StorageEvent) => {
    // Another tab changed the bag — checked out, or emptied it.
    if (event.key === STORAGE_KEY) setState({ lines: readStorage() });
  };

  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => SERVER_STATE;

/* ── Mutations ────────────────────────────────────────────────────────────── */

function addLine(slug: string, size: Size, quantity = 1) {
  const at = state.lines.findIndex((l) => l.slug === slug && l.size === size);

  const lines =
    at === -1
      ? [...state.lines, { slug, size, quantity: Math.min(quantity, MAX_PER_LINE) }]
      : state.lines.map((l, i) =>
          i === at ? { ...l, quantity: Math.min(l.quantity + quantity, MAX_PER_LINE) } : l,
        );

  commit(lines, { isOpen: true });
}

function setLineQuantity(slug: string, size: Size, quantity: number) {
  const lines =
    quantity <= 0
      ? state.lines.filter((l) => !(l.slug === slug && l.size === size))
      : state.lines.map((l) =>
          l.slug === slug && l.size === size
            ? { ...l, quantity: Math.min(quantity, MAX_PER_LINE) }
            : l,
        );

  commit(lines);
}

/* ── Hook ─────────────────────────────────────────────────────────────────── */

/**
 * Kept as a provider purely so the tree has one obvious place the bag is
 * mounted. The store itself is global, so this holds no state.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useCart() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const add = useCallback(
    (slug: string, size: Size, quantity = 1) => addLine(slug, size, quantity),
    [],
  );
  const setQuantity = useCallback(
    (slug: string, size: Size, quantity: number) => setLineQuantity(slug, size, quantity),
    [],
  );
  const remove = useCallback(
    (slug: string, size: Size) => setLineQuantity(slug, size, 0),
    [],
  );
  const clear = useCallback(() => commit([], { isOpen: false }), []);
  const open = useCallback(() => setState({ isOpen: true }), []);
  const close = useCallback(() => setState({ isOpen: false }), []);

  const { units, subtotal } = useMemo(() => {
    let u = 0;
    let s = 0;
    for (const line of snapshot.lines) {
      const product = getProduct(line.slug);
      if (!product) continue;
      u += line.quantity;
      s += product.price * line.quantity;
    }
    return { units: u, subtotal: s };
  }, [snapshot.lines]);

  return {
    lines: snapshot.lines,
    ready: snapshot.ready,
    isOpen: snapshot.isOpen,
    units,
    subtotal,
    add,
    setQuantity,
    remove,
    clear,
    open,
    close,
  };
}
