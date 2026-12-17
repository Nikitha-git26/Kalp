"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { cart, lineKey, useHydrated } from "@/lib/cart-store";
import type { CheckoutInput } from "@/lib/checkout-schema";
import { MIN_DELIVERY_DAYS, site } from "@/lib/config";
import { addDays, todayInIndia } from "@/lib/dates";
import { formatINR, pincodeAllowed } from "@/lib/pricing";
import type { PaymentMethod, ShopSettings } from "@/lib/types";
import { useLiveCart, type LiveIndex } from "../cart/useLiveCart";
import { indianStates } from "./indian-states";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (r: { error: { description: string } }) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// "Today" is only known in the browser, so the server renders no minimum.
const noop = () => () => {};
const useMinDeliveryDate = () => useSyncExternalStore(noop, () => addDays(todayInIndia(), MIN_DELIVERY_DAYS), () => "");

export function CheckoutForm({
  live,
  freshFlowerPincodes,
  payments,
}: {
  live: LiveIndex;
  freshFlowerPincodes: string[];
  payments: Pick<ShopSettings, "razorpay_enabled" | "upi_enabled">;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { state, lines, subtotal, shipping, total, needsLocalDelivery } = useLiveCart(live);
  const minDate = useMinDeliveryDate();
  const [isGift, setIsGift] = useState(true);
  const [pincode, setPincode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const methods = (["razorpay", "upi_qr"] as const).filter((m) =>
    m === "razorpay" ? payments.razorpay_enabled : payments.upi_enabled,
  );
  const [chosen, setChosen] = useState<PaymentMethod | null>(null);
  const method = chosen && methods.includes(chosen) ? chosen : (methods[0] ?? null);

  if (!hydrated) return <div className="min-h-[60vh]" />;
  if (lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="font-serif text-3xl">Your bag is empty</p>
        <Link href="/shop" className="btn btn-primary mt-8">
          Shop jewellery
        </Link>
      </div>
    );
  }

  const freshFlowerProblem =
    needsLocalDelivery && /^[0-9]{6}$/.test(pincode) && !pincodeAllowed(pincode, freshFlowerPincodes);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!method) return;
    setError(null);
    setBusy(true);
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "");
    const payload: CheckoutInput = {
      lines: lines.map((l) => ({ kind: l.kind, id: l.id, quantity: l.quantity })),
      note: state.note,
      letterForMe: state.letterForMe,
      occasion: state.letterForMe ? state.occasion : "",
      buyerName: get("buyerName"),
      buyerPhone: get("buyerPhone"),
      buyerEmail: get("buyerEmail"),
      isGift,
      recipientName: isGift ? get("recipientName") : "",
      recipientPhone: isGift ? get("recipientPhone") : "",
      addressLine1: get("addressLine1"),
      addressLine2: get("addressLine2"),
      city: get("city"),
      state: get("state"),
      pincode: get("pincode"),
      deliveryDate: get("deliveryDate"),
      paymentMethod: method,
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const order = await res.json();
      if (!res.ok) throw new Error(order.error ?? "Something went wrong. Please try again.");

      // UPI QR: the order page shows the QR code and asks for the UTR.
      if (order.method === "upi_qr") {
        router.push(`/order/${order.orderId}`);
        return;
      }

      if (!(await loadRazorpay()) || !window.Razorpay) {
        throw new Error("Couldn't load the payment window. Please check your internet connection and try again.");
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.razorpayOrderId,
        amount: order.amount,
        // The pieces are held for 20 minutes; close the payment window before that.
        timeout: 15 * 60,
        currency: "INR",
        name: site.fullName,
        description: `Order ${order.orderCode}`,
        image: `${window.location.origin}/logo.png`,
        prefill: { name: payload.buyerName, email: payload.buyerEmail, contact: payload.buyerPhone },
        theme: { color: "#a8726b" },
        // Only UPI and cards.
        config: {
          display: {
            blocks: { kalp: { name: "Pay with UPI or card", instruments: [{ method: "upi" }, { method: "card" }] } },
            sequence: ["block.kalp"],
            preferences: { show_default_blocks: false },
          },
        },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (response: RazorpayResponse) => {
          const verify = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          if (!verify.ok) {
            const body = await verify.json().catch(() => ({}));
            setError(`${body.error ?? "We couldn't confirm your payment."} Your order number is ${order.orderCode}.`);
            setBusy(false);
            return;
          }
          cart.clear();
          router.push(`/order/${order.orderId}`);
        },
      });
      rzp.on("payment.failed", (r) => setError(`Payment failed: ${r.error.description}. You can try again.`));
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-10 md:grid-cols-[1fr_22rem] md:items-start">
      <div className="space-y-10">
        <Fieldset title="Your details">
          <Field label="Full name" name="buyerName" autoComplete="name" required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" name="buyerPhone" type="tel" autoComplete="tel" inputMode="tel" placeholder="10-digit mobile" required />
            <Field label="Email" name="buyerEmail" type="email" autoComplete="email" required />
          </div>
        </Fieldset>

        <Fieldset title="Delivery">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-blush/40 p-4">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-rose" checked={isGift} onChange={(e) => setIsGift(e.target.checked)} />
            <span>
              <span className="block">This is a gift</span>
              <span className="text-xs text-muted">We&apos;ll deliver to the person you&apos;re gifting. Prices are never included in the box.</span>
            </span>
          </label>

          {isGift && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Recipient's name" name="recipientName" required />
              <Field label="Recipient's phone" name="recipientPhone" type="tel" inputMode="tel" placeholder="For the delivery partner" required />
            </div>
          )}

          <p className="text-sm text-muted">{isGift ? "Recipient's full address" : "Your full address"}</p>
          <Field label="House / flat, building, street" name="addressLine1" autoComplete="address-line1" required />
          <Field label="Area, landmark (optional)" name="addressLine2" autoComplete="address-line2" />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" name="city" autoComplete="address-level2" required />
            <div>
              <label className="label" htmlFor="state">State</label>
              <select id="state" name="state" className="field" defaultValue="Karnataka" autoComplete="address-level1" required>
                {indianStates.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <Field
              label="PIN code"
              name="pincode"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              pattern="[1-9][0-9]{5}"
              title="6-digit PIN code"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>
          {freshFlowerProblem && (
            <p className="rounded-xl bg-blush/60 p-3 text-sm text-rose">
              Fresh flowers can only be delivered in Bengaluru. Please change the PIN code or{" "}
              <Link href="/cart" className="underline">swap to the dried bouquet</Link>.
            </p>
          )}

          <div className="sm:w-1/2">
            <Field label="Preferred delivery date (optional)" name="deliveryDate" type="date" min={minDate || undefined} />
            <p className="mt-1 text-xs text-muted">We&apos;ll do our best to deliver on this day.</p>
          </div>
        </Fieldset>

        <Fieldset title="Payment">
          {methods.length === 0 ? (
            <p className="rounded-xl bg-blush/60 p-3 text-sm">
              Online payment is paused right now. Please <Link href="/contact" className="underline">message us</Link> to order.
            </p>
          ) : (
            methods.map((m) => (
              <label
                key={m}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl p-4 ring-1 transition ${method === m ? "bg-blush/40 ring-rose" : "bg-white ring-line"}`}
              >
                <input type="radio" name="paymentMethod" className="mt-1 h-4 w-4 accent-rose" checked={method === m} onChange={() => setChosen(m)} />
                <span>
                  <span className="block">{m === "razorpay" ? "Pay online: UPI or card" : "Pay by UPI QR"}</span>
                  <span className="text-xs text-muted">
                    {m === "razorpay"
                      ? "Secure payment through Razorpay. Your order is confirmed straight away."
                      : "Scan our QR code or use our UPI ID in any UPI app, then enter your 12-digit transaction ID (UTR). We confirm your order once we've checked the payment."}
                  </span>
                </span>
              </label>
            ))
          )}
        </Fieldset>
      </div>

      <aside className="space-y-4 rounded-3xl bg-cream p-6 ring-1 ring-line md:sticky md:top-24">
        <p className="font-serif text-2xl">Your order</p>
        <ul className="space-y-2 text-sm">
          {lines.map((l) => (
            <li key={lineKey(l)} className="flex justify-between gap-3">
              <span>
                {l.name} × {l.quantity}
              </span>
              <span className="shrink-0">{formatINR(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        {(state.note || state.letterForMe) && (
          <div className="rounded-xl bg-blush/40 p-3 text-xs">
            {state.note && <p className="whitespace-pre-line">“{state.note}”</p>}
            {state.letterForMe && <p className="mt-1 text-muted">We&apos;ll write the letter · {state.occasion}</p>}
            <Link href="/cart" className="mt-1 inline-block underline">Edit note</Link>
          </div>
        )}
        <dl className="space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd>{formatINR(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd>{shipping ? formatINR(shipping) : "Free"}</dd>
          </div>
          <div className="flex justify-between text-base">
            <dt>Total</dt>
            <dd>{formatINR(total)}</dd>
          </div>
        </dl>
        {error && (
          <p className="rounded-xl bg-blush/60 p-3 text-sm text-rose" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy || freshFlowerProblem || !method}>
          {busy ? "Please wait…" : method === "upi_qr" ? "Continue to UPI payment" : `Pay ${formatINR(total)}`}
        </button>
        <p className="text-center text-xs text-muted">No cash on delivery.</p>
        <p className="text-center text-xs text-muted">
          By paying you agree to our <Link href="/terms" className="underline">terms</Link> and{" "}
          <Link href="/returns" className="underline">returns policy</Link>.
        </p>
      </aside>
    </form>
  );
}

function Fieldset({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-4 font-serif text-2xl">{title}</legend>
      {children}
    </fieldset>
  );
}

function Field({ label, name, ...props }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input id={name} name={name} className="field" {...props} />
    </div>
  );
}
