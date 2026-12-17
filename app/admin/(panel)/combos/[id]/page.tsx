import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { ComboForm } from "../ComboForm";
import { getAdminCombos } from "../data";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function EditComboPage({ params }: PageProps<"/admin/combos/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { combos, products } = await getAdminCombos();
  const combo = combos.find((c) => c.id === id);
  if (!combo) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/combos" className="text-sm text-muted hover:text-ink">← Gift boxes</Link>
      <h1 className="font-serif text-4xl">{combo.name}</h1>
      <ComboForm combo={combo} products={products} />
    </div>
  );
}
