"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "@/lib/cart-store";
import { formatINR } from "@/lib/pricing";
import { upiPayLink, UTR_PATTERN, type ShopSettings } from "@/lib/types";

/** Shows the shop's UPI QR (never the UPI ID as text), then collects the customer's 12-digit UTR. */
export function UpiPayPanel({
  orderId,
  orderCode,
  amount,
  settings,
}: {
  orderId: string;
  orderCode: string;
  amount: number;
  settings: Pick<ShopSettings, "upi_id" | "upi_payee_name" | "upi_qr_image">;
}) {
  const router = useRouter();
  const [utr, setUtr] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!UTR_PATTERN.test(utr)) {
      setError("The UTR is the 12-digit number shown in your UPI app after paying.");
      return;
    }
    setBusy(true);
    setError(null);
    const res = await fetch("/api/checkout/upi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, utr }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Something went wrong. Please try again.");
      setBusy(false);
      return;
    }
    cart.clear();
    router.refresh();
  }

  return (
    <div className="mt-8 space-y-6 rounded-3xl bg-cream p-6 text-left ring-1 ring-line">
      <div className="text-center">
        <p className="label">Amount to pay</p>
        <p className="font-serif text-4xl">{formatINR(amount)}</p>
        <p className="mt-1 text-xs text-muted">Please pay this exact amount. Add “{orderCode}” as the note if your app asks.</p>
      </div>

      {settings.upi_qr_image && (
        <div className="mx-auto w-full max-w-64">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <Image src={settings.upi_qr_image} alt="Kalp UPI QR code" fill sizes="256px" className="object-contain" />
          </div>
          <p className="mt-2 text-center text-xs text-muted">Scan with any UPI app (GPay, PhonePe, Paytm…)</p>
          <p className="mt-1 text-center text-xs text-muted">
            On your phone? Take a screenshot and scan it from your gallery in any UPI app.
          </p>
        </div>
      )}

      {/* Opens the customer's UPI app directly. The UPI ID is never shown as text. */}
      <a href={upiPayLink(settings, amount, orderCode)} className="btn btn-primary w-full">
        Pay {formatINR(amount)} with a UPI app
      </a>

      <form onSubmit={submit} className="space-y-3 border-t border-line pt-5">
        <label htmlFor="utr" className="block">
          <span className="font-serif text-xl">After paying, enter your UPI transaction ID</span>
          <span className="mt-1 block text-xs text-muted">
            It&apos;s the 12-digit number called UTR, UPI Ref No. or Transaction ID in your payment app&apos;s receipt.
          </span>
        </label>
        <input
          id="utr"
          className="field text-center text-lg tracking-[0.2em] tabular-nums"
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          placeholder="123456789012"
          value={utr}
          onChange={(e) => setUtr(e.target.value.replace(/\D/g, "").slice(0, 12))}
        />
        {error && (
          <p className="text-sm text-rose" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy || utr.length !== 12}>
          {busy ? "Saving…" : "I've paid: submit UTR"}
        </button>
      </form>
    </div>
  );
}
