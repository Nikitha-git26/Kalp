import type { CartLine } from "./cart-store";
import type { Combo, Product } from "./types";

// Turn catalogue items into bag lines. Used by server pages to pass plain data to client components.

export const productLine = (p: Product): Omit<CartLine, "quantity"> => ({
  kind: "product",
  id: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  image: p.images[0] ?? null,
  category: p.category,
  localOnly: p.local_delivery_only,
  hasLetter: p.category === "letters",
});

export const comboLine = (c: Combo): Omit<CartLine, "quantity"> => ({
  kind: "combo",
  id: c.id,
  slug: c.slug,
  name: c.name,
  price: c.price,
  image: comboImage(c),
  category: "combo",
  localOnly: c.items.some((p) => p.local_delivery_only),
  hasLetter: c.items.some((p) => p.category === "letters"),
});

/** Current version of every item, keyed like bag lines, so the bag always shows today's prices. */
export function liveLines(products: Product[], combos: Combo[]) {
  const live: Record<string, Omit<CartLine, "quantity">> = {};
  for (const p of products) live[`product:${p.id}`] = productLine(p);
  for (const c of combos) live[`combo:${c.id}`] = comboLine(c);
  return live;
}

export const comboImage =(c: Combo) => c.image ?? c.items.find((p) => p.images[0])?.images[0] ?? null;

export const comboItemsTotal = (c: Combo) => c.items.reduce((sum, p) => sum + p.price, 0);
