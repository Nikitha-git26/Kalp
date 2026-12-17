"use client";

import Link from "next/link";
import { useState } from "react";
import { cart, maxFor, type CartLine } from "@/lib/cart-store";
import { GiftNoteFields } from "./GiftNoteFields";
import { QuantityStepper } from "./QuantityStepper";

export function AddToCartForm({
  line,
  letterLine,
}: {
  line: Omit<CartLine, "quantity">;
  letterLine?: Omit<CartLine, "quantity"> | null;
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (line.outOfStock) {
    return (
      <div className="space-y-2">
        <button type="button" className="btn w-full cursor-not-allowed bg-line text-muted" disabled aria-disabled>
          Out of stock
        </button>
        <p className="text-center text-sm text-muted">This piece has sold out. Message us to ask when it&apos;s back.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <GiftNoteFields letterLine={letterLine} pendingHasLetter={line.hasLetter} />

      {line.maxQuantity != null && line.maxQuantity <= 3 && (
        <p className="text-sm text-rose">Only {line.maxQuantity} left</p>
      )}
      <div className="flex items-center gap-3">
        <QuantityStepper value={quantity} max={maxFor(line)} onChange={setQuantity} />
        <button
          type="button"
          className="btn btn-primary flex-1"
          onClick={() => {
            cart.add(line, quantity);
            setAdded(true);
          }}
        >
          Add to bag
        </button>
      </div>

      {added && (
        <p className="flex items-center justify-between rounded-xl bg-cream px-4 py-3 text-sm ring-1 ring-line" role="status">
          <span>Added to your bag ✓</span>
          <Link href="/cart" className="underline underline-offset-4">
            View bag
          </Link>
        </p>
      )}
    </div>
  );
}
