import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { requireAdmin } from "@/lib/admin";
import { formatINR } from "@/lib/pricing";
import { secretClient } from "@/lib/supabase/clients";
import { categoryLabel, type Product } from "@/lib/types";

export default async function AdminProductsPage() {
  await requireAdmin();
  const { data, error } = await secretClient().from("products").select("*").order("sort_order").order("name");
  if (error) throw error;
  const products = data as Product[];

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-4xl">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">+ Add product</Link>
      </div>
      <p className="mt-2 text-sm text-muted">Jewellery, letters and bouquets. Tap a product to change its photos, price or description.</p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/products/${p.id}`} className="flex gap-3 rounded-2xl bg-cream p-3 ring-1 ring-line hover:ring-gold-soft">
              <div className="w-16 shrink-0">
                <ProductImage src={p.images[0]} alt="" category={p.category} sizes="64px" />
              </div>
              <div className="min-w-0">
                <p className="truncate">{p.name}</p>
                <p className="text-sm text-muted">{categoryLabel(p.category)} · {formatINR(p.price)}</p>
                {!p.is_active && <p className="text-xs text-rose">Hidden from shop</p>}
                {p.local_delivery_only && <p className="text-xs text-muted">Bengaluru only</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
