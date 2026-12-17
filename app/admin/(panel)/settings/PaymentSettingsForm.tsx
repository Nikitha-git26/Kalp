"use client";

import { useActionState, useState } from "react";
import type { ShopSettings } from "@/lib/types";
import { saveSettings } from "../../actions";
import { PhotoUploader } from "../PhotoUploader";
import { Switch } from "../Switch";

export function PaymentSettingsForm({ settings }: { settings: ShopSettings }) {
  const [state, action, pending] = useActionState(saveSettings, null);
  const [razorpay, setRazorpay] = useState(settings.razorpay_enabled);
  const [upi, setUpi] = useState(settings.upi_enabled);
  const [qr, setQr] = useState<string[]>(settings.upi_qr_image ? [settings.upi_qr_image] : []);

  return (
    <form action={action} className="mt-6 space-y-6 pb-28">
      {razorpay && <input type="hidden" name="razorpay_enabled" value="on" />}
      {upi && <input type="hidden" name="upi_enabled" value="on" />}
      <input type="hidden" name="upi_qr_image" value={qr[0] ?? ""} />

      <section className="flex items-center justify-between gap-4 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <div>
          <p>Razorpay (UPI and cards)</p>
          <p className="text-xs text-muted">Paid orders are confirmed automatically.</p>
        </div>
        <Switch checked={razorpay} onChange={setRazorpay} label="Razorpay on" />
      </section>

      <section className="space-y-4 rounded-2xl bg-cream p-4 ring-1 ring-line">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p>Pay by UPI QR</p>
            <p className="text-xs text-muted">Customers pay you directly and enter their UTR. You check your bank, then mark the order paid.</p>
          </div>
          <Switch checked={upi} onChange={setUpi} label="UPI QR on" />
        </div>

        <div>
          <p className="label">Your UPI QR image</p>
          <PhotoUploader value={qr} onChange={setQr} max={1} />
          <p className="mt-2 text-xs text-muted">Take a screenshot of the QR in your UPI app (PhonePe, GPay…) and upload it here.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="upi_id">UPI ID</label>
            <input id="upi_id" name="upi_id" className="field" defaultValue={settings.upi_id} autoCapitalize="none" required />
          </div>
          <div>
            <label className="label" htmlFor="upi_payee_name">Name shown in the UPI app</label>
            <input id="upi_payee_name" name="upi_payee_name" className="field" defaultValue={settings.upi_payee_name} required />
          </div>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-2">
          {state?.error && <p className="text-sm text-rose" role="alert">{state.error}</p>}
          {state?.ok && <p className="text-sm text-emerald-700" role="status">{state.ok}</p>}
          <button type="submit" className="btn btn-primary w-full" disabled={pending}>
            {pending ? "Saving…" : "Save payment settings"}
          </button>
        </div>
      </div>
    </form>
  );
}
