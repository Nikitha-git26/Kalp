import "server-only";
import { secretClient } from "@/lib/supabase/clients";
import type { Combo, Product } from "@/lib/types";

/** All gift boxes and products, including hidden ones, for the admin pages. */
export async function getAdminCombos() {
  const db = secretClient();
  const [combos, products] = await Promise.all([
    db.from("combos").select("*, combo_items(products(*))").order("sort_order"),
    db.from("products").select("*").order("sort_order").order("name"),
  ]);
  if (combos.error) throw combos.error;
  if (products.error) throw products.error;
  return {
    combos: combos.data.map(({ combo_items, ...c }) => ({
      ...c,
      items: (combo_items as { products: Product }[]).map((ci) => ci.products),
    })) as Combo[],
    products: products.data as Product[],
  };
}
