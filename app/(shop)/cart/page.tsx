import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { getCatalog } from "@/lib/catalog";
import { liveLines, productLine } from "@/lib/cart-lines";

export const metadata: Metadata = { title: "Your bag" };

export default async function CartPage() {
  const { products, combos } = await getCatalog();
  const letter = products.find((p) => p.category === "letters");

  return (
    <div className="container-page py-12 md:py-16">
      <h1 className="mb-10 text-center font-serif text-5xl">Your bag</h1>
      <CartView live={liveLines(products, combos)} letterLine={letter ? productLine(letter) : null} />
    </div>
  );
}
