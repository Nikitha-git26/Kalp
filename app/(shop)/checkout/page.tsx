import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getCatalog } from "@/lib/catalog";
import { liveLines } from "@/lib/cart-lines";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const { products, combos, freshFlowerPincodes, settings } = await getCatalog();
  return (
    <div className="container-page py-12 md:py-16">
      <h1 className="mb-10 text-center font-serif text-5xl">Checkout</h1>
      <CheckoutForm
        live={liveLines(products, combos)}
        freshFlowerPincodes={freshFlowerPincodes}
        payments={{ razorpay_enabled: settings.razorpay_enabled, upi_enabled: settings.upi_enabled }}
      />
    </div>
  );
}
