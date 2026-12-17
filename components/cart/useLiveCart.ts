"use client";

import { lineKey, useCart, type CartLine } from "@/lib/cart-store";
import { shippingFor } from "@/lib/pricing";

export type LiveIndex = Record<string, Omit<CartLine, "quantity">>;

/** The bag, refreshed with current prices. Items that were removed from the shop are listed separately. */
export function useLiveCart(live: LiveIndex) {
  const state = useCart();
  const lines: CartLine[] = [];
  const unavailable: CartLine[] = [];
  for (const line of state.lines) {
    const current = live[lineKey(line)];
    if (current) lines.push({ ...current, quantity: line.quantity });
    else unavailable.push(line);
  }
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const shipping = shippingFor(subtotal);
  return {
    state,
    lines,
    unavailable,
    subtotal,
    shipping,
    total: subtotal + shipping,
    hasLetter: lines.some((l) => l.hasLetter),
    needsLocalDelivery: lines.some((l) => l.localOnly),
  };
}
