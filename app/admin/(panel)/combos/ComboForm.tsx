"use client";

import { useActionState, useState, useTransition } from "react";
import { formatINR, suggestedComboPrice } from "@/lib/pricing";
import { categoryLabel, type Combo, type Product } from "@/lib/types";
import { deleteCombo, saveCombo, type FormState } from "../../actions";
import { PhotoUploader } from "../PhotoUploader";

export function ComboForm({ combo, products }: { combo?: Combo; products: Product[] }) {
  const [state, action, pending] = useActionState(saveCombo, null);
  const [selected, setSelected] = useState<string[]>(combo?.items.map((p) => p.id) ?? []);
  const [image, setImage] = useState<string[]>(combo?.image ? [combo.image] : []);
  const [price, setPrice] = useState(combo ? String(combo.price) : "");
  const [deleteState, setDeleteState] = useState<FormState>(null);
  const [deleting, startDelete] = useTransition();

  const itemsTotal = products.filter((p) => selected.includes(p.id)).reduce((sum, p) => sum + p.price, 0);
  const suggested = suggestedComboPrice(itemsTotal);
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <form action={action} className="max-w-2xl space-y-5">
      <input type="hidden" name="id" value={combo?.id ?? ""} />
      <input type="hidden" name="image" value={image[0] ?? ""} />

      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" className="field" defaultValue={combo?.name} placeholder="The Little Love Box" required />
      </div>

      <div>
        <label className="label" htmlFor="description">Short description</label>
        <textarea id="description" name="description" rows={3} className="field" defaultValue={combo?.description} />
      </div>

      <fieldset>
        <legend className="label">What&apos;s inside (choose at least two)</legend>
        <ul className="max-h-80 divide-y divide-line overflow-y-auto rounded-2xl bg-cream ring-1 ring-line">
          {products.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-3 px-4 py-3">
                <input
                  type="checkbox"
                  name="product_ids"
                  value={p.id}
                  checked={selected.includes(p.id)}
                  onChange={() => toggle(p.id)}
                  className="h-4 w-4 accent-rose"
                />
                <span className="flex-1">
                  {p.name}
                  <span className="block text-xs text-muted">
                    {categoryLabel(p.category)}
                    {!p.is_active && " · hidden from shop"}
                  </span>
                </span>
                <span className="text-sm text-muted">{formatINR(p.price)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="rounded-2xl bg-blush/40 p-4">
        <label className="label" htmlFor="price">Gift box price (₹)</label>
        <input
          id="price"
          name="price"
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          className="field"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
        {itemsTotal > 0 && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span>Items bought separately: {formatINR(itemsTotal)}</span>
            <button type="button" className="underline underline-offset-4" onClick={() => setPrice(String(suggested))}>
              Use suggested {formatINR(suggested)} (about 10% off)
            </button>
          </p>
        )}
      </div>

      <div>
        <p className="label">Photo (optional; otherwise the first item&apos;s photo is used)</p>
        <PhotoUploader value={image} onChange={setImage} max={1} />
      </div>

      <label className="flex items-start gap-3 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <input type="checkbox" name="is_active" defaultChecked={combo?.is_active ?? true} className="mt-1 h-4 w-4 accent-rose" />
        <span>Show on the home page</span>
      </label>

      <details className="rounded-2xl bg-cream p-4 text-sm ring-1 ring-line">
        <summary className="cursor-pointer">More settings</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="slug">Web address (leave empty to use the name)</label>
            <input id="slug" name="slug" className="field" defaultValue={combo?.slug} />
          </div>
          <div>
            <label className="label" htmlFor="sort_order">Position (smaller shows first)</label>
            <input id="sort_order" name="sort_order" type="number" className="field" defaultValue={combo?.sort_order ?? 0} />
          </div>
        </div>
      </details>

      {(state?.error || deleteState?.error) && <p className="text-sm text-rose" role="alert">{state?.error ?? deleteState?.error}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save gift box"}
        </button>
        {combo && (
          <button
            type="button"
            className="text-sm text-rose underline underline-offset-4"
            disabled={deleting}
            onClick={() => {
              if (confirm(`Delete “${combo.name}”? Past orders are not affected.`)) {
                startDelete(async () => setDeleteState(await deleteCombo(combo.id)));
              }
            }}
          >
            {deleting ? "Deleting…" : "Delete gift box"}
          </button>
        )}
      </div>
    </form>
  );
}
