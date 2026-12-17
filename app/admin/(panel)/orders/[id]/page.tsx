import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatINR } from "@/lib/pricing";
import { secretClient } from "@/lib/supabase/clients";
import { orderCode, orderStatusLabel, paymentMethodLabel, type Order } from "@/lib/types";
import { StatusBadge } from "../../StatusBadge";
import { OrderStatusButtons, ShipForm, UpiCheckButtons } from "./OrderForms";

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: order } = await secretClient().from("orders").select("*").eq("id", id).maybeSingle<Order>();
  if (!order) notFound();

  const paid = order.paid_at !== null;

  return (
    <div className="space-y-6">
      <Link href="/admin" className="text-sm text-muted hover:text-ink">← All orders</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl">{orderCode(order.order_number)}</h1>
        <StatusBadge status={order.status} label={orderStatusLabel[order.status]} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="space-y-2">
              {order.items.map((i) => (
                <li key={`${i.kind}:${i.id}`} className="flex justify-between gap-3">
                  <span>
                    {i.name} × {i.quantity}
                    {i.includes && <span className="block text-xs text-muted">{i.includes.join(", ")}</span>}
                  </span>
                  <span>{formatINR(i.line_total)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
              <Row label="Subtotal" value={formatINR(order.subtotal)} />
              <Row label="Shipping" value={order.shipping ? formatINR(order.shipping) : "Free"} />
              <Row label="Total" value={<strong>{formatINR(order.total)}</strong>} />
            </dl>
          </Card>

          <Card title="Personal note">
            {order.note ? (
              <p className="whitespace-pre-wrap rounded-xl bg-blush/50 p-3">{order.note}</p>
            ) : (
              <p className="text-muted">No note.</p>
            )}
            {order.letter_for_me && (
              <p className="mt-3">
                <strong>Write the letter for me</strong> · occasion: {order.letter_occasion}
              </p>
            )}
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card title="Buyer">
              <p>{order.buyer_name}</p>
              <p><a href={`tel:${order.buyer_phone}`} className="underline">{order.buyer_phone}</a></p>
              <p><a href={`mailto:${order.buyer_email}`} className="underline">{order.buyer_email}</a></p>
              <p className="mt-2 text-sm text-muted">Gift: {order.is_gift ? "Yes" : "No"}</p>
            </Card>
            <Card title={order.is_gift ? "Recipient & address" : "Delivery address"}>
              <p>{order.recipient_name}</p>
              <p><a href={`tel:${order.recipient_phone}`} className="underline">{order.recipient_phone}</a></p>
              <p className="mt-2">
                {order.address_line1}
                {order.address_line2 && <><br />{order.address_line2}</>}
                <br />
                {order.city}, {order.state} – {order.pincode}
              </p>
              <p className="mt-2 text-sm">
                Preferred delivery: {order.delivery_date ? <strong>{formatDate(order.delivery_date)}</strong> : "no preference"}
              </p>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card title="Payment">
            <dl className="space-y-1 text-sm">
              <Row label="Method" value={paymentMethodLabel[order.payment_method ?? "razorpay"]} />
              <Row label="Placed" value={formatDateTime(order.created_at)} />
              {order.payment_submitted_at && <Row label="UTR sent" value={formatDateTime(order.payment_submitted_at)} />}
              <Row label="Paid" value={order.paid_at ? formatDateTime(order.paid_at) : "Not paid"} />
              {order.razorpay_payment_id && <Row label="Razorpay ID" value={<code className="text-xs">{order.razorpay_payment_id}</code>} />}
              {order.upi_utr && <Row label="UPI UTR" value={<code className="text-base tracking-wider">{order.upi_utr}</code>} />}
            </dl>
            {order.status === "payment_pending" && <UpiCheckButtons id={order.id} amount={order.total} utr={order.upi_utr ?? ""} />}
          </Card>

          {paid && (
            <Card title="Shipping">
              {order.tracking_number && (
                <p className="mb-3 text-sm">
                  Shipped {order.shipped_at && formatDateTime(order.shipped_at)}
                  {order.courier && <> via {order.courier}</>} · <strong>{order.tracking_number}</strong>
                </p>
              )}
              {(order.status === "paid" || order.status === "shipped") && <ShipForm order={order} />}
              <OrderStatusButtons id={order.id} status={order.status} />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-cream p-5 ring-1 ring-line">
      <h2 className="mb-3 font-serif text-xl">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
