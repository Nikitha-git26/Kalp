export const jewelleryCategories = [
  { id: "rings", label: "Rings" },
  { id: "earrings", label: "Earrings" },
  { id: "necklaces", label: "Necklaces" },
  { id: "bracelets", label: "Bracelets" },
] as const;

export const addOnCategories = [
  { id: "letters", label: "Handwritten letters" },
  { id: "bouquets", label: "Flower bouquets" },
] as const;

export const allCategories = [...jewelleryCategories, ...addOnCategories];

export type Category = (typeof allCategories)[number]["id"];

export const categoryLabel = (id: string) =>
  allCategories.find((c) => c.id === id)?.label ?? id;

export const isJewellery = (category: string) =>
  jewelleryCategories.some((c) => c.id === category);

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  price: number;
  description: string;
  images: string[];
  local_delivery_only: boolean;
  is_active: boolean;
  sort_order: number;
};

export type Combo = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  image: string | null;
  is_active: boolean;
  sort_order: number;
  items: Product[];
};

export type OrderStatus =
  | "awaiting_payment"
  | "paid"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "payment_failed";

export const orderStatusLabel: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid – to pack",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  payment_failed: "Payment failed",
};

export type OrderItem = {
  kind: "product" | "combo";
  id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  includes?: string[]; // product names inside a combo
};

export type Order = {
  id: string;
  order_number: number;
  status: OrderStatus;
  buyer_name: string;
  buyer_phone: string;
  buyer_email: string;
  is_gift: boolean;
  recipient_name: string;
  recipient_phone: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  delivery_date: string | null;
  note: string;
  letter_for_me: boolean;
  letter_occasion: string | null;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  paid_at: string | null;
  courier: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
  created_at: string;
};

export const orderCode = (n: number) => `KALP-${n}`;
