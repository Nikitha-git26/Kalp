"use client";

import { useSyncExternalStore } from "react";
import type { Occasion } from "./config";

// The shopping bag lives in the visitor's browser (localStorage).
// Prices here are only for display: the server recalculates everything at checkout.

export type CartLine = {
  kind: "product" | "combo";
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  category: string; // product category, or "combo"
  quantity: number;
  localOnly: boolean; // contains fresh flowers
  hasLetter: boolean; // is or contains the handwritten letter
  outOfStock?: boolean;
  maxQuantity?: number | null; // pieces left; null = not counted
};

export type CartState = {
  lines: CartLine[];
  note: string;
  letterForMe: boolean;
  occasion: Occasion | "";
};

const STORAGE_KEY = "kalp-cart-v1";
const MAX_QUANTITY = 10;
const EMPTY: CartState = { lines: [], note: "", letterForMe: false, occasion: "" };

let state: CartState | null = null;
const listeners = new Set<() => void>();

function load(): CartState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function getSnapshot() {
  if (state === null) state = load();
  return state;
}

function update(next: Partial<CartState>) {
  state = { ...getSnapshot(), ...next };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private browsing can block storage; the bag still works until the tab closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const lineKey = (line: Pick<CartLine, "kind" | "id">) => `${line.kind}:${line.id}`;
export const maxFor = (line: Pick<CartLine, "maxQuantity">) =>
  Math.max(1, Math.min(MAX_QUANTITY, line.maxQuantity ?? MAX_QUANTITY));
const clamp = (q: number, line: Pick<CartLine, "maxQuantity">) => Math.min(maxFor(line), Math.max(1, Math.floor(q)));

export const cart = {
  add(line: Omit<CartLine, "quantity">, quantity = 1) {
    const lines = getSnapshot().lines;
    const existing = lines.find((l) => lineKey(l) === lineKey(line));
    update({
      lines: existing
        ? lines.map((l) => (l === existing ? { ...l, ...line, quantity: clamp(l.quantity + quantity, line) } : l))
        : [...lines, { ...line, quantity: clamp(quantity, line) }],
    });
  },
  setQuantity(key: string, quantity: number) {
    update({ lines: getSnapshot().lines.map((l) => (lineKey(l) === key ? { ...l, quantity: clamp(quantity, l) } : l)) });
  },
  remove(key: string) {
    update({ lines: getSnapshot().lines.filter((l) => lineKey(l) !== key) });
  },
  setNote(note: string) {
    update({ note });
  },
  setLetterForMe(letterForMe: boolean) {
    update({ letterForMe });
  },
  setOccasion(occasion: CartState["occasion"]) {
    update({ occasion });
  },
  clear() {
    update(EMPTY);
  },
};

export function useCart() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

const noop = () => () => {};

/** False while the page is still showing the server-rendered (empty) bag. */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}

export const cartCount =(s: CartState) => s.lines.reduce((n, l) => n + l.quantity, 0);
export const cartSubtotal = (s: CartState) => s.lines.reduce((n, l) => n + l.price * l.quantity, 0);
