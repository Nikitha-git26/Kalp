"use client";

import { useActionState, useTransition } from "react";
import type { Order, OrderStatus } from "@/lib/types";
import { markShipped, setOrderStatus } from "../../../actions";

export function ShipForm({ order }: { order: Order }) {
  const [state, action, pending] = useActionState(markShipped, null);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={order.id} />
      <div>
        <label className="label" htmlFor="courier">Courier (optional)</label>
        <input id="courier" name="courier" className="field" placeholder="e.g. Delhivery, India Post" defaultValue={order.courier ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="tracking_number">Tracking number</label>
        <input id="tracking_number" name="tracking_number" className="field" defaultValue={order.tracking_number ?? ""} required />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="notify" defaultChecked className="h-4 w-4 accent-rose" />
        Email the tracking number to the customer
      </label>
      {state?.error && <p className="text-sm text-rose">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Saving…" : order.status === "shipped" ? "Update tracking" : "Mark as shipped"}
      </button>
    </form>
  );
}

export function OrderStatusButtons({ id, status }: { id: string; status: OrderStatus }) {
  const [pending, start] = useTransition();
  const set = (s: "delivered" | "cancelled" | "paid") => start(() => setOrderStatus(id, s));

  return (
    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 text-sm">
      {status === "shipped" && (
        <button type="button" className="btn btn-outline py-2" disabled={pending} onClick={() => set("delivered")}>
          Mark delivered
        </button>
      )}
      {status !== "cancelled" && (
        <button
          type="button"
          className="px-2 text-muted underline underline-offset-4"
          disabled={pending}
          onClick={() => {
            if (confirm("Cancel this order? Remember to refund the customer from your Razorpay dashboard.")) set("cancelled");
          }}
        >
          Cancel order
        </button>
      )}
      {status !== "paid" && (
        <button type="button" className="px-2 text-muted underline underline-offset-4" disabled={pending} onClick={() => set("paid")}>
          Move back to “To pack”
        </button>
      )}
    </div>
  );
}
