import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { secretClient } from "@/lib/supabase/clients";
import type { Product } from "@/lib/types";
import { ProductForm } from "../ProductForm";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: product } = await secretClient().from("products").select("*").eq("id", id).maybeSingle<Product>();
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/products" className="text-sm text-muted hover:text-ink">← Products</Link>
      <h1 className="font-serif text-4xl">{product.name}</h1>
      <ProductForm product={product} />
    </div>
  );
}
