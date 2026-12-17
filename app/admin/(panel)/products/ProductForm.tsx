"use client";

import { useActionState, useState, useTransition } from "react";
import { allCategories, type Product } from "@/lib/types";
import { deleteProduct, saveProduct, type FormState } from "../../actions";
import { PhotoUploader } from "../PhotoUploader";

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [deleteState, setDeleteState] = useState<FormState>(null);
  const [deleting, startDelete] = useTransition();

  return (
    <form action={action} className="max-w-2xl space-y-5">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" className="field" defaultValue={product?.name} required />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="category">Type</label>
          <select id="category" name="category" className="field" defaultValue={product?.category ?? "rings"}>
            {allCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="price">Price (₹)</label>
          <input id="price" name="price" type="number" min={0} step={1} inputMode="numeric" className="field" defaultValue={product?.price} required />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="description">Short description</label>
        <textarea id="description" name="description" rows={4} className="field" defaultValue={product?.description} />
      </div>

      <div>
        <p className="label">Photos</p>
        <PhotoUploader value={images} onChange={setImages} />
      </div>

      <div className="space-y-3 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <label className="flex items-start gap-3">
          <input type="checkbox" name="is_active" defaultChecked={product?.is_active ?? true} className="mt-1 h-4 w-4 accent-rose" />
          <span>Show in shop<span className="block text-xs text-muted">Untick to hide it without deleting.</span></span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="local_delivery_only" defaultChecked={product?.local_delivery_only} className="mt-1 h-4 w-4 accent-rose" />
          <span>
            Fresh flowers: deliver only to my PIN codes
            <span className="block text-xs text-muted">Shoppers outside the PIN codes on the “PIN codes” page can&apos;t order it.</span>
          </span>
        </label>
      </div>

      <details className="rounded-2xl bg-cream p-4 text-sm ring-1 ring-line">
        <summary className="cursor-pointer">More settings</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="slug">Web address (leave empty to use the name)</label>
            <input id="slug" name="slug" className="field" defaultValue={product?.slug} placeholder="dainty-heart-ring" />
          </div>
          <div>
            <label className="label" htmlFor="sort_order">Position (smaller shows first)</label>
            <input id="sort_order" name="sort_order" type="number" className="field" defaultValue={product?.sort_order ?? 0} />
          </div>
        </div>
      </details>

      {(state?.error || deleteState?.error) && <p className="text-sm text-rose" role="alert">{state?.error ?? deleteState?.error}</p>}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Saving…" : "Save product"}
        </button>
        {product && (
          <button
            type="button"
            className="text-sm text-rose underline underline-offset-4"
            disabled={deleting}
            onClick={() => {
              if (confirm(`Delete “${product.name}” for good? Past orders are not affected.`)) {
                startDelete(async () => setDeleteState(await deleteProduct(product.id)));
              }
            }}
          >
            {deleting ? "Deleting…" : "Delete product"}
          </button>
        )}
      </div>
    </form>
  );
}
