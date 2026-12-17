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
  is_active: boolean; // false = draft, hidden from the shop
  sort_order: number;
  stock: number | null; // null = not counted (made to order)
  sold_out: boolean; // the manual "Out of stock" switch
  created_at: string;
  is_new?: boolean; // added in the last NEW_BADGE_DAYS days (set by the catalogue)
};

export const NEW_BADGE_DAYS = 14;
export const LOW_STOCK_LEVEL = 2;

export const isOutOfStock = (p: Pick<Product, "stock" | "sold_out">) => p.sold_out || (p.stock !== null && p.stock <= 0);

/** How many a shopper may buy: null when not counted. */
export const availableStock = (p: Pick<Product, "stock" | "sold_out">) => (p.sold_out ? 0 : p.stock);

export const comboOutOfStock = (c: Pick<Combo, "items">) => c.items.some(isOutOfStock);

/** In-stock items first, keeping the existing order within each group. */
export const inStockFirst = <T,>(items: T[], outOfStock: (item: T) => boolean) =>
  [...items.filter((i) => !outOfStock(i)), ...items.filter(outOfStock)];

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
  | "payment_pending"
  | "paid"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "payment_failed";

export const orderStatusLabel: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment",
  payment_pending: "Payment pending – check bank",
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
  payment_method: PaymentMethod;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  upi_utr: string | null; // 12-digit UPI transaction ID the customer entered
  payment_submitted_at: string | null;
  paid_at: string | null;
  courier: string | null;
  tracking_number: string | null;
  shipped_at: string | null;
  created_at: string;
};

export type PaymentMethod = "razorpay" | "upi_qr";

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  razorpay: "Razorpay (UPI / card)",
  upi_qr: "UPI QR (checked by hand)",
};

/** Payment options, switched on and off from the admin page. */
export type ShopSettings = {
  razorpay_enabled: boolean;
  upi_enabled: boolean;
  upi_id: string;
  upi_payee_name: string;
  upi_qr_image: string | null;
};

// Used until 003_upi_qr.sql has been run in Supabase.
export const defaultShopSettings: ShopSettings = {
  razorpay_enabled: true,
  upi_enabled: false,
  upi_id: "8838491590@ibl",
  upi_payee_name: "Kalp Studioo",
  upi_qr_image: null,
};

export const UTR_PATTERN = /^\d{12}$/;

/** Opens the customer's UPI app with your UPI ID, the amount and the order number filled in. */
export const upiPayLink = (s: Pick<ShopSettings, "upi_id" | "upi_payee_name">, amount: number, note: string) =>
  `upi://pay?${new URLSearchParams({ pa: s.upi_id, pn: s.upi_payee_name, am: amount.toFixed(2), cu: "INR", tn: note })}`;

/** One product's stock after an order was paid (from commit_order_stock). */
export type StockRow = { item_id: string; product_name: string; stock_left: number | null; oversold: boolean };

export const orderCode = (n: number) => `KALP-${n}`;
