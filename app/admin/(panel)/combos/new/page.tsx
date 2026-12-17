import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { ComboForm } from "../ComboForm";
import { getAdminCombos } from "../data";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function NewComboPage() {
  await requireAdmin();
  const { products } = await getAdminCombos();
  return (
    <div className="space-y-6">
      <Link href="/admin/combos" className="text-sm text-muted hover:text-ink">← Gift boxes</Link>
      <h1 className="font-serif text-4xl">Add a gift box</h1>
      <ComboForm products={products} />
    </div>
  );
}
