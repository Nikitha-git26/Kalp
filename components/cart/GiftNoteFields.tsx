"use client";

import { NOTE_MAX_LENGTH, occasions, type Occasion } from "@/lib/config";
import { cart, useCart, type CartLine } from "@/lib/cart-store";
import { formatINR } from "@/lib/pricing";

/** The personal note and "Write the letter for me" options. One note per order, kept with the bag. */
export function GiftNoteFields({
  letterLine,
  pendingHasLetter = false,
}: {
  letterLine?: Omit<CartLine, "quantity"> | null;
  // True when the item about to be added already includes a letter.
  pendingHasLetter?: boolean;
}) {
  const state = useCart();
  const hasLetter = pendingHasLetter || state.lines.some((l) => l.hasLetter);

  return (
    <div className="space-y-4 rounded-2xl bg-blush/40 p-4 md:p-5">
      <div>
        <label htmlFor="gift-note" className="font-serif text-xl">
          Write a note for your loved one
        </label>
        <p className="mb-2 text-xs text-muted">We add it to your gift on a little card. One note per order.</p>
        <textarea
          id="gift-note"
          className="field min-h-28 resize-y"
          maxLength={NOTE_MAX_LENGTH}
          placeholder="Happy birthday, my favourite person…"
          value={state.note}
          onChange={(e) => cart.setNote(e.target.value.slice(0, NOTE_MAX_LENGTH))}
        />
        <p className="mt-1 text-right text-xs text-muted">
          {state.note.length}/{NOTE_MAX_LENGTH}
        </p>
      </div>

      <div className="space-y-3 border-t border-blush-deep/50 pt-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 accent-rose"
            checked={state.letterForMe}
            onChange={(e) => cart.setLetterForMe(e.target.checked)}
          />
          <span>
            <span className="block">Write the letter for me</span>
            <span className="text-xs text-muted">Tell us the occasion and we&apos;ll handwrite a heartfelt letter.</span>
          </span>
        </label>

        {state.letterForMe && (
          <div className="space-y-3 pl-7">
            <select
              className="field"
              aria-label="Occasion"
              value={state.occasion}
              onChange={(e) => cart.setOccasion(e.target.value as Occasion | "")}
            >
              <option value="">Choose the occasion</option>
              {occasions.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            {!hasLetter && letterLine && (
              <div className="rounded-xl bg-cream p-3 text-sm">
                <p className="mb-2">This needs a handwritten letter in your bag.</p>
                <button type="button" className="btn btn-outline py-2" onClick={() => cart.add(letterLine)}>
                  Add the letter · {formatINR(letterLine.price)}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
