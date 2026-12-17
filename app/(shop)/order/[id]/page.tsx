import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { whatsappUrl } from "@/lib/config";
import { formatDate } from "@/lib/dates";
import { formatINR } from "@/lib/pricing";
import { secretClient } from "@/lib/supabase/clients";
import { orderCode, type Order } from "@/lib/types";

export const metadata: Metadata = { title: "Thank you", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <div className="container-page max-w-2xl py-12 md:py-20">
      <Suspense fallback={<p className="text-center text-muted">Loading your order…</p>}>
        <OrderDetails params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetails({ params }: Pick<PageProps<"/order/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const { data: order } = await secretClient().from("orders").select("*").eq("id", id).maybeSingle<Order>();
  if (!order) notFound();

  const code = orderCode(order.order_number);
  const confirmed = order.status !== "awaiting_payment" && order.status !== "payment_failed";

  return (
    <div className="text-center">
      <p className="eyebrow">Order {code}</p>
      <h1 className="mt-3 font-serif text-5xl">{confirmed ? "Thank you!" : "Almost there"}</h1>
      <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted">
        {confirmed
          ? `Your payment was successful. We've emailed a confirmation to ${order.buyer_email}, and we'll send tracking details once your gift is on its way.`
          : "We're still confirming your payment with Razorpay. This usually takes a minute. Refresh this page shortly, or message us if it doesn't update."}
      </p>

      <div className="mt-10 space-y-3 rounded-3xl bg-cream p-6 text-left ring-1 ring-line">
        <ul className="space-y-2 text-sm">
          {order.items.map((i) => (
            <li key={`${i.kind}:${i.id}`} className="flex justify-between gap-3">
              <span>
                {i.name} × {i.quantity}
              </span>
              <span>{formatINR(i.line_total)}</span>
            </li>
          ))}
          <li className="flex justify-between gap-3 text-muted">
            <span>Shipping</span>
            <span>{order.shipping ? formatINR(order.shipping) : "Free"}</span>
          </li>
          <li className="flex justify-between gap-3 border-t border-line pt-2 text-base">
            <span>Total</span>
            <span>{formatINR(order.total)}</span>
          </li>
        </ul>
        <p className="border-t border-line pt-3 text-sm text-muted">
          Delivering to {order.recipient_name}, {order.city} {order.pincode}
          {order.delivery_date && <> · preferred date {formatDate(order.delivery_date)}</>}
        </p>
      </div>

      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/shop" className="btn btn-primary">
          Continue shopping
        </Link>
        <a href={whatsappUrl(`Hi Kalp! About my order ${code}`)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
          Message us
        </a>
      </div>
    </div>
  );
}
