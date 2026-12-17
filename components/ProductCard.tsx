import Link from "next/link";
import { comboImage, comboItemsTotal } from "@/lib/cart-lines";
import { formatINR } from "@/lib/pricing";
import { comboOutOfStock, isOutOfStock, type Combo, type Product } from "@/lib/types";
import { ProductImage, StockBadges } from "./ProductImage";

export function ProductCard({ product }: { product: Product }) {
  const soldOut = isOutOfStock(product);
  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="transition duration-300 group-hover:opacity-90">
        <ProductImage src={product.images[0]} alt={product.name} category={product.category} dimmed={soldOut}>
          <StockBadges isNew={product.is_new} outOfStock={soldOut} />
        </ProductImage>
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <h3 className={`font-serif text-lg leading-snug md:text-xl ${soldOut ? "text-muted" : ""}`}>{product.name}</h3>
        <p className="text-sm text-muted">{formatINR(product.price)}</p>
        {product.local_delivery_only && <p className="text-xs text-rose">Bengaluru delivery only</p>}
      </div>
    </Link>
  );
}

export function ComboCard({ combo }: { combo: Combo }) {
  const itemsTotal = comboItemsTotal(combo);
  return (
    <Link href={`/combo/${combo.slug}`} className="group block rounded-3xl bg-cream p-3 ring-1 ring-line transition hover:ring-gold-soft">
      <ProductImage src={comboImage(combo)} alt={combo.name} category="combo" sizes="(min-width: 768px) 33vw, 90vw" dimmed={comboOutOfStock(combo)}>
        <StockBadges outOfStock={comboOutOfStock(combo)} />
      </ProductImage>
      <div className="space-y-2 px-2 pb-2 pt-4">
        <h3 className="font-serif text-2xl leading-tight">{combo.name}</h3>
        <p className="text-sm text-muted">{combo.items.map((p) => p.name).join(" · ")}</p>
        <p className="flex items-baseline gap-2">
          <span className="text-lg">{formatINR(combo.price)}</span>
          {itemsTotal > combo.price && (
            <>
              <s className="text-sm text-muted">{formatINR(itemsTotal)}</s>
              <span className="text-xs tracking-wide text-rose">Save {formatINR(itemsTotal - combo.price)}</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
