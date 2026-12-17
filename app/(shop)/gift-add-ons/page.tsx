import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { getCatalog } from "@/lib/catalog";
import { inStockFirst, isOutOfStock } from "@/lib/types";

export const metadata: Metadata = {
  title: "Gift add-ons",
  description: "Handwritten letters and flower bouquets to go with your gift.",
};

export default async function GiftAddOnsPage() {
  const { products } = await getCatalog();
  const letters = inStockFirst(products.filter((p) => p.category === "letters"), isOutOfStock);
  const bouquets = inStockFirst(products.filter((p) => p.category === "bouquets"), isOutOfStock);

  return (
    <div className="container-page py-12 md:py-16">
      <div className="mb-12 text-center">
        <p className="eyebrow">Make it personal</p>
        <h1 className="mt-3 font-serif text-5xl">Gift add-ons</h1>
        <p className="mx-auto mt-4 max-w-lg leading-relaxed text-muted">
          Buy them on their own, or add them to any piece of jewellery. Every order can carry a free personal note.
        </p>
      </div>

      <Section
        title="Handwritten letters"
        text="Write your own words and we'll handwrite them on textured paper sealed with wax, or tick “Write the letter for me”, choose the occasion and we'll write it."
        products={letters}
      />
      <Section
        title="Flower bouquets"
        text="Fresh flowers are delivered in Bengaluru only. Our dried and preserved bouquets travel safely anywhere in India and last for months."
        products={bouquets}
      />
    </div>
  );
}

function Section({ title, text, products }: { title: string; text: string; products: Awaited<ReturnType<typeof getCatalog>>["products"] }) {
  if (products.length === 0) return null;
  return (
    <section className="mb-16">
      <div className="mb-6 max-w-2xl">
        <h2 className="font-serif text-3xl">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
