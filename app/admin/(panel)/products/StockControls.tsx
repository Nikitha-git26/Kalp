"use client";

import { useTransition } from "react";
import { LOW_STOCK_LEVEL, type Product } from "@/lib/types";
import { adjustStock, setSoldOut } from "../../actions";
import { Switch } from "../Switch";

/** Quick stock changes from the product list, without opening the product. */
export function StockControls({ product }: { product: Pick<Product, "id" | "name" | "stock" | "sold_out"> }) {
  const [pending, start] = useTransition();
  const { stock } = product;
  const low = stock !== null && stock <= LOW_STOCK_LEVEL;

  return (
    <div className={`flex items-center justify-between gap-3 border-t border-line pt-3 ${pending ? "opacity-60" : ""}`}>
      {stock === null ? (
        <p className="text-sm text-muted">Stock not counted</p>
      ) : (
        <div className="flex items-center rounded-full bg-white ring-1 ring-line">
          <button
            type="button"
            aria-label={`One less ${product.name}`}
            className="h-10 w-10 text-lg disabled:opacity-30"
            disabled={pending || stock <= 0}
            onClick={() => start(() => adjustStock(product.id, -1))}
          >
            −
          </button>
          <span className={`min-w-14 text-center text-sm tabular-nums ${low ? "text-rose" : ""}`}>{stock} left</span>
          <button
            type="button"
            aria-label={`One more ${product.name}`}
            className="h-10 w-10 text-lg disabled:opacity-30"
            disabled={pending}
            onClick={() => start(() => adjustStock(product.id, 1))}
          >
            +
          </button>
        </div>
      )}
      <label className="flex items-center gap-2 text-xs text-muted">
        {product.sold_out ? "Out of stock" : "In stock"}
        <Switch
          checked={!product.sold_out}
          disabled={pending}
          label={`${product.name} in stock`}
          onChange={(inStock) => start(() => setSoldOut(product.id, !inStock))}
        />
      </label>
    </div>
  );
}
