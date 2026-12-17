import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient, supabaseConfigured } from "./supabase/clients";
import { defaultShopSettings, NEW_BADGE_DAYS, type Combo, type Product, type ShopSettings } from "./types";

export const CATALOG_TAG = "catalog";

export type Catalog = {
  products: Product[];
  combos: Combo[];
  freshFlowerPincodes: string[];
  settings: ShopSettings;
};

export const SETTINGS_COLUMNS = "razorpay_enabled, upi_enabled, upi_id, upi_payee_name, upi_qr_image";

const PRODUCT_COLUMNS =
  "id, slug, name, category, price, description, images, local_delivery_only, is_active, sort_order, stock, sold_out, created_at";

/**
 * Everything the shop pages show, cached and refreshed whenever the admin saves a change
 * or stock changes. Only published products and combos are returned (row level security).
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  if (!supabaseConfigured) {
    console.warn("Supabase is not configured yet, so the shop is empty. See README.md.");
    return { products: [], combos: [], freshFlowerPincodes: [], settings: defaultShopSettings };
  }

  const db = publicClient();
  const [products, combos, pincodes, settings] = await Promise.all([
    db.from("products").select(PRODUCT_COLUMNS).order("sort_order").order("name"),
    db
      .from("combos")
      .select(`id, slug, name, description, price, image, is_active, sort_order, combo_items(products(${PRODUCT_COLUMNS}))`)
      .order("sort_order"),
    db.from("delivery_pincodes").select("code"),
    db.from("shop_settings").select(SETTINGS_COLUMNS).maybeSingle<ShopSettings>(),
  ]);
  if (products.error) throw products.error;
  if (combos.error) throw combos.error;
  if (pincodes.error) throw pincodes.error;

  // Read the time inside the cache, so "New" badges refresh with the catalogue (at least hourly).
  const newSince = Date.now() - NEW_BADGE_DAYS * 24 * 60 * 60 * 1000;
  const withBadge = (p: Product): Product => ({ ...p, is_new: new Date(p.created_at).getTime() >= newSince });

  return {
    products: (products.data as Product[]).map(withBadge),
    combos: combos.data.map(({ combo_items, ...combo }) => ({
      ...combo,
      // Hidden products come back as null; leave them out.
      items: (combo_items as unknown as { products: Product | null }[])
        .map((ci) => ci.products)
        .filter((p): p is Product => p !== null)
        .map(withBadge)
        .sort((a, b) => a.sort_order - b.sort_order),
    })),
    freshFlowerPincodes: pincodes.data.map((p) => p.code),
    // Falls back to Razorpay only until 003_upi_qr.sql has been run.
    settings: settings.data ?? defaultShopSettings,
  };
}
