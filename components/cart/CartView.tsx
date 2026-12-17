"use client";

import Link from "next/link";
import { cart, lineKey, maxFor, useHydrated, type CartLine } from "@/lib/cart-store";
import { shipping as shippingConfig } from "@/lib/config";
import { formatINR } from "@/lib/pricing";
import { ProductImage } from "../ProductImage";
import { GiftNoteFields } from "./GiftNoteFields";
import { QuantityStepper } from "./QuantityStepper";
import { useLiveCart, type LiveIndex } from "./useLiveCart";

export function CartView({ live, letterLine }: { live: LiveIndex; letterLine: Omit<CartLine, "quantity"> | null }) {
  const hydrated = useHydrated();
  const { state, lines, unavailable, soldOut, subtotal, shipping, total, hasLetter } = useLiveCart(live);

  if (!hydrated) return <div className="min-h-[40vh]" />;

  if (lines.length === 0 && unavailable.length === 0 && soldOut.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-3xl">Your bag is empty</p>
        <p className="mt-2 text-muted">Find something lovely for someone lovely.</p>
        <Link href="/shop" className="btn btn-primary mt-8">
          Shop jewellery
        </Link>
      </div>
    );
  }

  const letterProblem = state.letterForMe && (!state.occasion ? "Please choose the occasion for your letter." : !hasLetter ? "Please add the handwritten letter to your bag." : null);
  const toFreeShipping = shippingConfig.freeFrom - subtotal;

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_22rem] md:items-start">
      <div className="space-y-8">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={lineKey(line)} className="flex gap-4 py-5">
              <Link href={line.kind === "combo" ? `/combo/${line.slug}` : `/product/${line.slug}`} className="w-24 shrink-0 md:w-28">
                <ProductImage src={line.image} alt={line.name} category={line.category} sizes="112px" />
              </Link>
              <div className="flex flex-1 flex-col justify-between gap-3">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-serif text-xl leading-tight">{line.name}</p>
                    <p className="mt-1 text-sm text-muted">{formatINR(line.price)}</p>
                    {line.localOnly && <p className="mt-1 text-xs text-rose">Fresh flowers · Bengaluru only</p>}
                    {line.reduced ? (
                      <p className="mt-1 text-xs text-rose">Only {line.quantity} left, so we&apos;ve reduced the quantity</p>
                    ) : (
                      line.maxQuantity != null && line.maxQuantity <= 3 && <p className="mt-1 text-xs text-rose">Only {line.maxQuantity} left</p>
                    )}
                  </div>
                  <p className="shrink-0">{formatINR(line.price * line.quantity)}</p>
                </div>
                <div className="flex items-center justify-between">
                  <QuantityStepper value={line.quantity} max={maxFor(line)} onChange={(q) => cart.setQuantity(lineKey(line), q)} />
                  <button type="button" className="text-sm text-muted underline underline-offset-4" onClick={() => cart.remove(lineKey(line))}>
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {soldOut.length > 0 && (
          <div className="rounded-2xl bg-blush/50 p-4 text-sm">
            <p className="mb-2">Sorry, these have sold out and won&apos;t be included:</p>
            <ul className="space-y-1">
              {soldOut.map((l) => (
                <li key={lineKey(l)} className="flex justify-between gap-3">
                  <span>
                    {l.name} <span className="text-muted">· Out of stock</span>
                  </span>
                  <button type="button" className="underline" onClick={() => cart.remove(lineKey(l))}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {unavailable.length > 0 && (
          <div className="rounded-2xl bg-blush/50 p-4 text-sm">
            <p className="mb-2">These items are no longer available and won&apos;t be included:</p>
            <ul className="space-y-1">
              {unavailable.map((l) => (
                <li key={lineKey(l)} className="flex justify-between">
                  {l.name}
                  <button type="button" className="underline" onClick={() => cart.remove(lineKey(l))}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <GiftNoteFields letterLine={letterLine} />
      </div>

      <aside className="space-y-4 rounded-3xl bg-cream p-6 ring-1 ring-line md:sticky md:top-24">
        <p className="font-serif text-2xl">Summary</p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatINR(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd>{shipping ? formatINR(shipping) : "Free"}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 text-base">
            <dt>Total</dt>
            <dd>{formatINR(total)}</dd>
          </div>
        </dl>
        {toFreeShipping > 0 && subtotal > 0 && (
          <p className="text-xs text-rose">Add {formatINR(toFreeShipping)} more for free shipping.</p>
        )}
        {letterProblem && <p className="text-sm text-rose">{letterProblem}</p>}
        {lines.length > 0 && !letterProblem ? (
          <Link href="/checkout" className="btn btn-primary w-full">
            Checkout
          </Link>
        ) : (
          <button type="button" className="btn btn-primary w-full" disabled>
            Checkout
          </button>
        )}
        <p className="text-center text-xs text-muted">Secure payment by UPI or card via Razorpay</p>
      </aside>
    </div>
  );
}
