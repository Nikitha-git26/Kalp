import type { OrderStatus } from "@/lib/types";

const colours: Record<OrderStatus, string> = {
  awaiting_payment: "bg-line text-muted",
  payment_pending: "bg-amber-100 text-amber-900",
  payment_failed: "bg-line text-muted",
  paid: "bg-gold-soft/60 text-ink",
  shipped: "bg-blush text-rose",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-line text-muted line-through",
};

export function StatusBadge({ status, label }: { status: OrderStatus; label: string }) {
  return <span className={`rounded-full px-3 py-1 text-xs ${colours[status]}`}>{label}</span>;
}
