import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import { requireAdmin } from "@/lib/admin";
import { comboImage, comboItemsTotal } from "@/lib/cart-lines";
import { formatINR } from "@/lib/pricing";
import { getAdminCombos } from "./data";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function AdminCombosPage() {
  await requireAdmin();
  const { combos } = await getAdminCombos();

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif text-4xl">Gift boxes</h1>
        <Link href="/admin/combos/new" className="btn btn-primary">+ Add gift box</Link>
      </div>
      <p className="mt-2 text-sm text-muted">Ready-made combos shown on the home page.</p>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {combos.map((c) => (
          <li key={c.id}>
            <Link href={`/admin/combos/${c.id}`} className="flex gap-3 rounded-2xl bg-cream p-3 ring-1 ring-line hover:ring-gold-soft">
              <div className="w-16 shrink-0">
                <ProductImage src={comboImage(c)} alt="" category="combo" sizes="64px" />
              </div>
              <div className="min-w-0">
                <p>{c.name}</p>
                <p className="text-sm">
                  {formatINR(c.price)} <s className="text-muted">{formatINR(comboItemsTotal(c))}</s>
                </p>
                <p className="text-xs text-muted">{c.items.map((p) => p.name).join(" · ")}</p>
                {!c.is_active && <p className="text-xs text-rose">Hidden</p>}
                {c.items.some((p) => !p.is_active) && <p className="text-xs text-rose">Contains a hidden product</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
