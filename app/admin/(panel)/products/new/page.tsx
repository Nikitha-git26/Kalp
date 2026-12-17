import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ProductForm } from "../ProductForm";

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-muted hover:text-ink">← Products</Link>
      <h1 className="font-serif text-4xl">Add a product</h1>
      <ProductForm />
    </div>
  );
}
