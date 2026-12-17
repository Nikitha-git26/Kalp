import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/ProductCard";
import { getCatalog } from "@/lib/catalog";
import { inStockFirst, isJewellery, isOutOfStock, jewelleryCategories } from "@/lib/types";

export const metadata: Metadata = {
  title: "Shop jewellery",
  description: "Minimalist rings, earrings, necklaces and bracelets from Kalp.",
};

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mb-8 text-center">
        <p className="eyebrow">Minimalist jewellery</p>
        <h1 className="mt-3 font-serif text-5xl">Shop</h1>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <FilteredProducts searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FilteredProducts({ searchParams }: Pick<PageProps<"/shop">, "searchParams">) {
  const { type } = await searchParams;
  const { products } = await getCatalog();
  const active = jewelleryCategories.find((c) => c.id === type)?.id;
  const shown = inStockFirst(
    products.filter((p) => (active ? p.category === active : isJewellery(p.category))),
    isOutOfStock,
  );

  const chip = (selected: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm transition ${selected ? "bg-ink text-cream" : "bg-cream ring-1 ring-line hover:ring-gold-soft"}`;

  return (
    <>
      <nav aria-label="Filter by type" className="-mx-5 mb-10 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:justify-center md:px-0">
        <Link href="/shop" className={chip(!active)} scroll={false}>
          All
        </Link>
        {jewelleryCategories.map((c) => (
          <Link key={c.id} href={`/shop?type=${c.id}`} className={chip(active === c.id)} scroll={false}>
            {c.label}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="py-16 text-center text-muted">Nothing here yet. New pieces are coming soon.</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-blush/40" />
      ))}
    </div>
  );
}
