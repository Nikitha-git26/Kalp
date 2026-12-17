import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatINR } from "@/lib/pricing";
import { secretClient } from "@/lib/supabase/clients";
import { orderCode, orderStatusLabel, type Order } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

const filters = [
  { id: "check", label: "Check UPI payment", statuses: ["payment_pending"] },
  { id: "paid", label: "To pack", statuses: ["paid"] },
  { id: "shipped", label: "Shipped", statuses: ["shipped"] },
  { id: "delivered", label: "Delivered", statuses: ["delivered"] },
  { id: "all", label: "All paid", statuses: ["paid", "shipped", "delivered", "cancelled"] },
  { id: "unpaid", label: "Unpaid / abandoned", statuses: ["awaiting_payment", "payment_failed"] },
] as const;

// Needs the login session on every visit, so navigations here wait for the server.
export const instant = false;

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const { status } = await searchParams;
  const db = secretClient();

  // UPI payments waiting for a bank check come first when there are any.
  const { count: toCheck } = await db
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "payment_pending");
  const filter = filters.find((f) => f.id === status) ?? (toCheck ? filters[0] : filters[1]);

  const { data, error } = await db
    .from("orders")
    .select("*")
    .in("status", [...filter.statuses])
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const orders = data as Order[];

  return (
    <div>
      <h1 className="font-serif text-4xl">Orders</h1>
      <nav className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
        {filters.map((f) => (
          <Link
            key={f.id}
            href={`/admin?status=${f.id}`}
            className={`shrink-0 rounded-full px-4 py-2 text-sm ${f.id === filter.id ? "bg-ink text-cream" : "bg-cream ring-1 ring-line"}`}
          >
            {f.label}
            {f.id === "check" && toCheck ? (
              <span className="ml-1.5 rounded-full bg-rose px-1.5 text-xs text-white">{toCheck}</span>
            ) : null}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="py-16 text-center text-muted">No orders here.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="block rounded-2xl bg-cream p-4 ring-1 ring-line transition hover:ring-gold-soft">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">
                    {orderCode(o.order_number)} · {o.buyer_name}
                  </p>
                  <StatusBadge status={o.status} label={orderStatusLabel[o.status]} />
                </div>
                <p className="mt-1 text-sm text-muted">
                  {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                </p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span>{formatINR(o.total)}</span>
                  <span className="text-muted">{formatDateTime(o.created_at)}</span>
                  <span className="text-muted">To {o.city} {o.pincode}</span>
                  {o.delivery_date && <span className="text-rose">Deliver by {formatDate(o.delivery_date)}</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
