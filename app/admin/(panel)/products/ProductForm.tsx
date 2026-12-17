"use client";

import { useActionState, useState, useTransition } from "react";
import { allCategories, LOW_STOCK_LEVEL, type Product } from "@/lib/types";
import { deleteProduct, saveProduct, type FormState } from "../../actions";
import { PhotoUploader } from "../PhotoUploader";
import { Switch } from "../Switch";

export function ProductForm({ product }: { product?: Product }) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [category, setCategory] = useState<string>(product?.category ?? "rings");
  const [inStock, setInStock] = useState(!product?.sold_out);
  const [stock, setStock] = useState(product ? (product.stock === null ? "" : String(product.stock)) : "1");
  const [deleteState, setDeleteState] = useState<FormState>(null);
  const [deleting, startDelete] = useTransition();
  const published = product?.is_active ?? false;
  const error = state?.error ?? deleteState?.error;

  return (
    <form action={action} className="max-w-2xl space-y-6 pb-28">
      {/* Pressing Enter in a field keeps the product as it is (draft stays draft, published stays published). */}
      <button type="submit" name="intent" value={published ? "publish" : "draft"} className="sr-only" tabIndex={-1} aria-hidden />
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="stock_original" value={product ? (product.stock === null ? "" : String(product.stock)) : ""} />
      {!inStock && <input type="hidden" name="sold_out" value="on" />}

      {product && (
        <p className={`inline-block rounded-full px-3 py-1 text-xs ${published ? "bg-emerald-100 text-emerald-800" : "bg-line text-muted"}`}>
          {published ? "Published: visible in the shop" : "Draft: hidden from the shop"}
        </p>
      )}

      <section className="space-y-3">
        <p className="label">Photos</p>
        <PhotoUploader value={images} onChange={setImages} />
      </section>

      <div>
        <label className="label" htmlFor="name">Name</label>
        <input id="name" name="name" className="field" defaultValue={product?.name} placeholder="Dainty Heart Ring" required />
      </div>

      <fieldset>
        <legend className="label">Category</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {allCategories.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              onClick={() => setCategory(c.id)}
              className={`rounded-xl px-3 py-3 text-sm ring-1 transition ${category === c.id ? "bg-ink text-cream ring-ink" : "bg-white ring-line"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="price">Price (₹)</label>
          <input id="price" name="price" type="number" min={0} step={1} inputMode="numeric" className="field" defaultValue={product?.price} required />
        </div>
        <div>
          <label className="label" htmlFor="stock">Stock quantity</label>
          <input
            id="stock"
            name="stock"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            className="field"
            placeholder="Not counted"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
        </div>
      </div>
      <p className="-mt-3 text-xs leading-relaxed text-muted">
        Stock goes down by itself when an order is paid. Leave it empty for things you make to order, like letters. You&apos;ll
        get an email when it drops to {LOW_STOCK_LEVEL} or below.
      </p>

      <div className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <div>
          <p>{inStock ? "In stock" : "Out of stock"}</p>
          <p className="text-xs text-muted">
            {inStock
              ? stock === "0"
                ? "Stock is 0, so it shows as out of stock anyway."
                : "Turn off to mark it out of stock, whatever the number."
              : "Shoppers see “Out of stock” and can't add it to their bag."}
          </p>
        </div>
        <Switch checked={inStock} onChange={setInStock} label="In stock" />
      </div>

      <div>
        <label className="label" htmlFor="description">Short description</label>
        <textarea id="description" name="description" rows={4} className="field" defaultValue={product?.description} />
      </div>

      {(category === "bouquets" || product?.local_delivery_only) && (
        <label className="flex items-start gap-3 rounded-2xl bg-cream p-4 ring-1 ring-line">
          <input type="checkbox" name="local_delivery_only" defaultChecked={product?.local_delivery_only} className="mt-1 h-5 w-5 accent-rose" />
          <span>
            Fresh flowers: deliver only to my PIN codes
            <span className="block text-xs text-muted">Shoppers outside the PIN codes on the “PIN codes” page can&apos;t order it.</span>
          </span>
        </label>
      )}

      <details className="rounded-2xl bg-cream p-4 text-sm ring-1 ring-line">
        <summary className="cursor-pointer py-1">More settings</summary>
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
          {deleting ? "Deleting…" : "Delete this product"}
        </button>
      )}

      {/* Save buttons stay at the bottom of the screen on phones. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-2">
          {error && <p className="text-sm text-rose" role="alert">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" name="intent" value="draft" className="btn btn-outline flex-1 px-3" disabled={pending}>
              {published ? "Unpublish" : "Save draft"}
            </button>
            <button type="submit" name="intent" value="publish" className="btn btn-primary flex-[1.4] px-3" disabled={pending}>
              {pending ? "Saving…" : published ? "Save" : "Publish"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
