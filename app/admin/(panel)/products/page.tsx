import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { requireAdmin } from "@/lib/admin";
import { formatINR } from "@/lib/pricing";
import { secretClient } from "@/lib/supabase/clients";
import { categoryLabel, isOutOfStock, LOW_STOCK_LEVEL, type Product } from "@/lib/types";
import { StockControls } from "./StockControls";

const filters = [
  { id: "all", label: "All", match: () => true },
  { id: "published", label: "Published", match: (p: Product) => p.is_active },
  { id: "drafts", label: "Drafts", match: (p: Product) => !p.is_active },
  { id: "low", label: `Low stock (${LOW_STOCK_LEVEL} or less)`, match: (p: Product) => p.stock !== null && p.stock <= LOW_STOCK_LEVEL && !isOutOfStock(p) },
  { id: "out", label: "Out of stock", match: (p: Product) => isOutOfStock(p) },
] as const;

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const { filter: filterId } = await searchParams;
  const filter = filters.find((f) => f.id === filterId) ?? filters[0];

  const db = secretClient();
  // Give back stock held by checkouts that were never paid, so the numbers here are right.
  await db.rpc("release_expired_reservations");
  const { data, error } = await db.from("products").select("*").order("sort_order").order("name");
  if (error) throw error;
  const all = data as Product[];
  const products = all.filter(filter.match);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-4xl">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary px-4">
          + Add product
        </Link>
      </div>

      <nav className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0">
        {filters.map((f) => {
          const count = all.filter(f.match).length;
          return (
            <Link
              key={f.id}
              href={`/admin/products?filter=${f.id}`}
              className={`shrink-0 rounded-full px-4 py-2 text-sm ${f.id === filter.id ? "bg-ink text-cream" : "bg-cream ring-1 ring-line"}`}
            >
              {f.label} · {count}
            </Link>
          );
        })}
      </nav>

      {products.length === 0 ? (
        <p className="py-16 text-center text-muted">No products here.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <li key={p.id} className="space-y-3 rounded-2xl bg-cream p-3 ring-1 ring-line">
              <Link href={`/admin/products/${p.id}`} className="flex gap-3">
                <div className="w-20 shrink-0">
                  <ProductImage src={p.images[0]} alt="" category={p.category} sizes="80px" dimmed={isOutOfStock(p)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.name}</p>
                  <p className="text-sm text-muted">
                    {categoryLabel(p.category)} · {formatINR(p.price)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[0.7rem]">
                    {!p.is_active && <span className="rounded-full bg-line px-2 py-0.5 text-muted">Draft</span>}
                    {isOutOfStock(p) && <span className="rounded-full bg-ink px-2 py-0.5 text-cream">Out of stock</span>}
                    {p.local_delivery_only && <span className="rounded-full bg-blush px-2 py-0.5 text-rose">Bengaluru only</span>}
                  </div>
                  <p className="mt-1.5 text-xs text-rose underline underline-offset-2">Edit →</p>
                </div>
              </Link>
              <StockControls product={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
