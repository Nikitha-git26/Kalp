import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient, supabaseConfigured } from "./supabase/clients";
import type { Combo, Product } from "./types";

export const CATALOG_TAG = "catalog";

export type Catalog = {
  products: Product[];
  combos: Combo[];
  freshFlowerPincodes: string[];
};

const PRODUCT_COLUMNS =
  "id, slug, name, category, price, description, images, local_delivery_only, is_active, sort_order";

/**
 * Everything the shop pages show, cached and refreshed whenever the admin saves a change.
 * Only active products and combos are returned (row level security).
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  if (!supabaseConfigured) {
    console.warn("Supabase is not configured yet, so the shop is empty. See README.md.");
    return { products: [], combos: [], freshFlowerPincodes: [] };
  }

  const db = publicClient();
  const [products, combos, pincodes] = await Promise.all([
    db.from("products").select(PRODUCT_COLUMNS).order("sort_order").order("name"),
    db
      .from("combos")
      .select(`id, slug, name, description, price, image, is_active, sort_order, combo_items(products(${PRODUCT_COLUMNS}))`)
      .order("sort_order"),
    db.from("delivery_pincodes").select("code"),
  ]);
  if (products.error) throw products.error;
  if (combos.error) throw combos.error;
  if (pincodes.error) throw pincodes.error;

  return {
    products: products.data as Product[],
    combos: combos.data.map(({ combo_items, ...combo }) => ({
      ...combo,
      // Hidden products come back as null; leave them out.
      items: (combo_items as unknown as { products: Product | null }[])
        .map((ci) => ci.products)
        .filter((p): p is Product => p !== null)
        .sort((a, b) => a.sort_order - b.sort_order),
    })),
    freshFlowerPincodes: pincodes.data.map((p) => p.code),
  };
}
