import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartForm } from "@/components/cart/AddToCartForm";
import { PincodeChecker } from "@/components/PincodeChecker";
import { ProductImage, StockBadges } from "@/components/ProductImage";
import { getCatalog } from "@/lib/catalog";
import { shipping } from "@/lib/config";
import { productLine } from "@/lib/cart-lines";
import { formatINR } from "@/lib/pricing";
import { categoryLabel, isJewellery, isOutOfStock } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const product = (await getCatalog()).products.find((p) => p.slug === slug);
  return product ? { title: product.name, description: product.description } : {};
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<div className="container-page min-h-[70vh]" />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/product/[slug]">, "params">) {
  const { slug } = await params;
  const { products, freshFlowerPincodes } = await getCatalog();
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const letter = products.find((p) => p.category === "letters");
  const backHref = isJewellery(product.category) ? `/shop?type=${product.category}` : "/gift-add-ons";
  const [cover, ...more] = product.images;

  return (
    <div className="container-page py-8 md:py-14">
      <Link href={backHref} className="text-sm text-muted hover:text-ink">
        ← {categoryLabel(product.category)}
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-14">
        <div className="space-y-3">
          <ProductImage
            src={cover}
            alt={product.name}
            category={product.category}
            sizes="(min-width: 768px) 50vw, 100vw"
            preload
            dimmed={isOutOfStock(product)}
          >
            <StockBadges isNew={product.is_new} outOfStock={isOutOfStock(product)} />
          </ProductImage>
          {more.length > 0 && (
            <div className="grid grid-cols-3 gap-3">
              {more.map((src, i) => (
                <ProductImage key={src} src={src} alt={`${product.name} photo ${i + 2}`} category={product.category} sizes="20vw" />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="eyebrow">{categoryLabel(product.category)}</p>
            <h1 className="mt-2 font-serif text-4xl md:text-5xl">{product.name}</h1>
            <p className="mt-3 text-xl">{formatINR(product.price)}</p>
          </div>
          <p className="whitespace-pre-line leading-relaxed text-muted">{product.description}</p>

          {product.local_delivery_only && <PincodeChecker allowed={freshFlowerPincodes} />}

          <AddToCartForm line={productLine(product)} letterLine={letter ? productLine(letter) : null} />

          <ul className="space-y-1.5 border-t border-line pt-5 text-sm text-muted">
            <li>✦ Packed by hand in a Kalp gift box</li>
            <li>✦ Free shipping on orders of {formatINR(shipping.freeFrom)} or more</li>
            <li>
              ✦ Questions? <Link href="/contact" className="underline underline-offset-4">Message us</Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
