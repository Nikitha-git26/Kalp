import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartForm } from "@/components/cart/AddToCartForm";
import { PincodeChecker } from "@/components/PincodeChecker";
import { ProductImage, StockBadges } from "@/components/ProductImage";
import { getCatalog } from "@/lib/catalog";
import { comboImage, comboItemsTotal, comboLine, productLine } from "@/lib/cart-lines";
import { formatINR } from "@/lib/pricing";
import { comboOutOfStock, isOutOfStock } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/combo/[slug]">) {
  const { slug } = await params;
  const combo = (await getCatalog()).combos.find((c) => c.slug === slug);
  return combo ? { title: combo.name, description: combo.description } : {};
}

export default function ComboPage({ params }: PageProps<"/combo/[slug]">) {
  return (
    <Suspense fallback={<div className="container-page min-h-[70vh]" />}>
      <ComboDetails params={params} />
    </Suspense>
  );
}

async function ComboDetails({ params }: Pick<PageProps<"/combo/[slug]">, "params">) {
  const { slug } = await params;
  const { combos, products, freshFlowerPincodes } = await getCatalog();
  const combo = combos.find((c) => c.slug === slug);
  if (!combo) notFound();

  const letter = products.find((p) => p.category === "letters");
  const itemsTotal = comboItemsTotal(combo);

  return (
    <div className="container-page py-8 md:py-14">
      <Link href="/#gift-boxes" className="text-sm text-muted hover:text-ink">
        ← Gift boxes
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-14">
        <ProductImage
          src={comboImage(combo)}
          alt={combo.name}
          category="combo"
          sizes="(min-width: 768px) 50vw, 100vw"
          preload
          dimmed={comboOutOfStock(combo)}
        >
          <StockBadges outOfStock={comboOutOfStock(combo)} />
        </ProductImage>

        <div className="space-y-6">
          <div>
            <p className="eyebrow">Gift box</p>
            <h1 className="mt-2 font-serif text-4xl md:text-5xl">{combo.name}</h1>
            <p className="mt-3 flex items-baseline gap-3 text-xl">
              {formatINR(combo.price)}
              {itemsTotal > combo.price && (
                <>
                  <s className="text-base text-muted">{formatINR(itemsTotal)}</s>
                  <span className="text-sm text-rose">You save {formatINR(itemsTotal - combo.price)}</span>
                </>
              )}
            </p>
          </div>
          <p className="whitespace-pre-line leading-relaxed text-muted">{combo.description}</p>

          <div>
            <p className="label">Inside the box</p>
            <ul className="divide-y divide-line rounded-2xl bg-cream ring-1 ring-line">
              {combo.items.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link href={`/product/${p.slug}`} className="hover:text-rose">
                    {p.name}
                  </Link>
                  <span className="text-sm text-muted">{isOutOfStock(p) ? "Out of stock" : formatINR(p.price)}</span>
                </li>
              ))}
            </ul>
          </div>

          {combo.items.some((p) => p.local_delivery_only) && <PincodeChecker allowed={freshFlowerPincodes} />}

          <AddToCartForm line={comboLine(combo)} letterLine={letter ? productLine(letter) : null} />
        </div>
      </div>
    </div>
  );
}
