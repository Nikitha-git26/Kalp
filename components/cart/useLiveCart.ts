"use client";

import { lineKey, maxFor, useCart, type CartLine } from "@/lib/cart-store";
import { shippingFor } from "@/lib/pricing";

export type LiveIndex = Record<string, Omit<CartLine, "quantity">>;

/**
 * The bag, refreshed with current prices and stock. Items that were removed from the shop or
 * have sold out are listed separately, and quantities are capped at the pieces left.
 */
export function useLiveCart(live: LiveIndex) {
  const state = useCart();
  const lines: (CartLine & { reduced: boolean })[] = [];
  const unavailable: CartLine[] = [];
  const soldOut: CartLine[] = [];
  for (const line of state.lines) {
    const current = live[lineKey(line)];
    if (!current) unavailable.push(line);
    else if (current.outOfStock) soldOut.push({ ...current, quantity: line.quantity });
    else {
      const quantity = Math.min(line.quantity, maxFor(current));
      lines.push({ ...current, quantity, reduced: quantity < line.quantity });
    }
  }
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const shipping = shippingFor(subtotal);
  return {
    state,
    lines,
    unavailable,
    soldOut,
    subtotal,
    shipping,
    total: subtotal + shipping,
    hasLetter: lines.some((l) => l.hasLetter),
    needsLocalDelivery: lines.some((l) => l.localOnly),
  };
}
