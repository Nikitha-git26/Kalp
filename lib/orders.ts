import "server-only";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG, SETTINGS_COLUMNS } from "./catalog";
import { MIN_DELIVERY_DAYS } from "./config";
import { normalisePhone, type CheckoutData } from "./checkout-schema";
import { addDays, todayInIndia } from "./dates";
import { sendLowStockAlert, sendNewOrderNotification, sendOrderConfirmation } from "./email";
import { pincodeAllowed, shippingFor } from "./pricing";
import { capturePayment, createRazorpayOrder, fetchPayment, razorpayKeyId } from "./razorpay";
import { secretClient } from "./supabase/clients";
import {
  defaultShopSettings,
  LOW_STOCK_LEVEL,
  orderCode,
  UTR_PATTERN,
  type Order,
  type OrderItem,
  type ShopSettings,
  type StockRow,
} from "./types";

/** A problem the shopper can fix; its message is shown to them. */
export class CheckoutError extends Error {}

type ProductRow = { id: string; name: string; price: number; category: string; local_delivery_only: boolean };

// Stock changed, so shop pages should show the new "Out of stock" labels.
const refreshShop = () => revalidateTag(CATALOG_TAG, "max");

/** Payment settings straight from the database (not cached), for decisions about money. */
export async function currentSettings(): Promise<ShopSettings> {
  const { data } = await secretClient().from("shop_settings").select(SETTINGS_COLUMNS).maybeSingle<ShopSettings>();
  return data ?? defaultShopSettings;
}

/**
 * Prices the bag from the database (never from the browser), checks delivery rules,
 * holds the stock for 20 minutes and saves the order. For Razorpay it also opens a Razorpay
 * order for the total; for UPI QR the customer pays by hand and then enters their UTR.
 */
export async function createOrder(data: CheckoutData) {
  const db = secretClient();
  const settings = await currentSettings();
  if (data.paymentMethod === "razorpay" ? !settings.razorpay_enabled : !settings.upi_enabled) {
    throw new CheckoutError("That payment option isn't available right now. Please choose another one.");
  }
  const productIds = data.lines.filter((l) => l.kind === "product").map((l) => l.id);
  const comboIds = data.lines.filter((l) => l.kind === "combo").map((l) => l.id);

  const [products, combos, pincodes] = await Promise.all([
    db.from("products").select("id, name, price, category, local_delivery_only").in("id", productIds).eq("is_active", true),
    db
      .from("combos")
      .select("id, name, price, combo_items(products(id, name, price, category, local_delivery_only))")
      .in("id", comboIds)
      .eq("is_active", true),
    db.from("delivery_pincodes").select("code"),
  ]);
  if (products.error) throw products.error;
  if (combos.error) throw combos.error;
  if (pincodes.error) throw pincodes.error;

  const items: OrderItem[] = [];
  const units = new Map<string, number>(); // pieces taken from stock, per product
  const take = (productId: string, quantity: number) => units.set(productId, (units.get(productId) ?? 0) + quantity);
  let needsLocalDelivery = false;
  let hasLetter = false;

  for (const line of data.lines) {
    if (line.kind === "product") {
      const p = products.data.find((x) => x.id === line.id);
      if (!p) throw new CheckoutError("Something in your bag is no longer available. Please remove it and try again.");
      needsLocalDelivery ||= p.local_delivery_only;
      hasLetter ||= p.category === "letters";
      take(p.id, line.quantity);
      items.push({ kind: "product", id: p.id, name: p.name, unit_price: p.price, quantity: line.quantity, line_total: p.price * line.quantity });
    } else {
      const c = combos.data.find((x) => x.id === line.id);
      if (!c) throw new CheckoutError("A gift box in your bag is no longer available. Please remove it and try again.");
      const contents = (c.combo_items as unknown as { products: ProductRow }[]).map((ci) => ci.products);
      needsLocalDelivery ||= contents.some((p) => p.local_delivery_only);
      hasLetter ||= contents.some((p) => p.category === "letters");
      contents.forEach((p) => take(p.id, line.quantity));
      items.push({
        kind: "combo",
        id: c.id,
        name: c.name,
        unit_price: c.price,
        quantity: line.quantity,
        line_total: c.price * line.quantity,
        includes: contents.map((p) => p.name),
      });
    }
  }

  if (needsLocalDelivery && !pincodeAllowed(data.pincode, pincodes.data.map((p) => p.code))) {
    throw new CheckoutError(
      "Fresh flowers can only be delivered in Bengaluru. Please change the PIN code or swap to the dried flower bouquet.",
    );
  }
  if (data.letterForMe && !hasLetter) {
    throw new CheckoutError("You asked us to write the letter, so please add a handwritten letter to your bag.");
  }
  if (data.deliveryDate) {
    const today = todayInIndia();
    if (data.deliveryDate < addDays(today, MIN_DELIVERY_DAYS) || data.deliveryDate > addDays(today, 90)) {
      throw new CheckoutError(`Please choose a delivery date at least ${MIN_DELIVERY_DAYS} days from today.`);
    }
  }

  const subtotal = items.reduce((sum, i) => sum + i.line_total, 0);
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  // Give back stock held by checkouts that were never paid.
  const released = await db.rpc("release_expired_reservations");
  if (released.error) throw released.error;
  if (released.data) refreshShop();

  const { data: order, error } = await db
    .from("orders")
    .insert({
      buyer_name: data.buyerName,
      buyer_phone: data.buyerPhone,
      buyer_email: data.buyerEmail,
      is_gift: data.isGift,
      recipient_name: data.isGift ? data.recipientName : data.buyerName,
      recipient_phone: data.isGift ? normalisePhone(data.recipientPhone) : data.buyerPhone,
      address_line1: data.addressLine1,
      address_line2: data.addressLine2,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      delivery_date: data.deliveryDate || null,
      note: data.note,
      letter_for_me: data.letterForMe,
      letter_occasion: data.letterForMe ? data.occasion : null,
      items,
      subtotal,
      shipping,
      total,
      stock_units: [...units].map(([product_id, quantity]) => ({ product_id, quantity })),
      payment_method: data.paymentMethod,
    })
    .select("id, order_number")
    .single();
  if (error) throw error;

  // Hold the pieces. This fails if someone else just bought the last one.
  const reserved = await db.rpc("reserve_order_stock", { p_order_id: order.id });
  if (reserved.error) {
    await db.from("orders").delete().eq("id", order.id);
    if (reserved.error.message === "OUT_OF_STOCK") {
      const { name, available } = JSON.parse(reserved.error.details) as { name: string; available: number };
      refreshShop();
      throw new CheckoutError(
        available > 0
          ? `Sorry, only ${available} of “${name}” left. Please lower the quantity in your bag.`
          : `Sorry, “${name}” has just sold out. Please remove it from your bag.`,
      );
    }
    throw reserved.error;
  }
  refreshShop();

  if (data.paymentMethod === "upi_qr") {
    return { method: "upi_qr" as const, orderId: order.id as string, orderCode: orderCode(order.order_number) };
  }

  let rzpOrder;
  try {
    rzpOrder = await createRazorpayOrder(total * 100, orderCode(order.order_number), { order_id: order.id });
    const { error: linkError } = await db.from("orders").update({ razorpay_order_id: rzpOrder.id }).eq("id", order.id);
    if (linkError) throw linkError;
  } catch (err) {
    await db.rpc("release_order_stock", { p_order_id: order.id });
    refreshShop();
    throw err;
  }

  return {
    method: "razorpay" as const,
    orderId: order.id as string,
    orderCode: orderCode(order.order_number),
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    keyId: razorpayKeyId(),
  };
}

/**
 * Marks an order as paid, but only after asking Razorpay directly that the money was received
 * for this order and for the right amount. Safe to call twice (checkout and webhook):
 * only the first call sends the emails.
 */
export async function confirmPayment(razorpayOrderId: string, paymentId: string): Promise<Order> {
  const db = secretClient();
  const { data: order, error } = await db.from("orders").select("*").eq("razorpay_order_id", razorpayOrderId).maybeSingle<Order>();
  if (error) throw error;
  if (!order) throw new Error(`No order found for Razorpay order ${razorpayOrderId}`);
  if (order.status !== "awaiting_payment" && order.status !== "payment_failed") return order;

  let payment = await fetchPayment(paymentId);
  if (payment.order_id !== razorpayOrderId || payment.currency !== "INR" || payment.amount !== order.total * 100) {
    throw new Error(`Payment ${paymentId} does not match order ${order.id}`);
  }
  if (payment.status === "authorized") {
    try {
      payment = await capturePayment(paymentId, payment.amount);
    } catch {
      payment = await fetchPayment(paymentId); // it may have been captured by the other request meanwhile
    }
  }
  if (payment.status !== "captured") throw new Error(`Payment ${paymentId} is ${payment.status}, not captured`);

  const { data: updated, error: updateError } = await db
    .from("orders")
    .update({ status: "paid", razorpay_payment_id: paymentId, paid_at: new Date().toISOString() })
    .eq("id", order.id)
    .in("status", ["awaiting_payment", "payment_failed"])
    .select("*")
    .maybeSingle<Order>();
  if (updateError) throw updateError;
  if (!updated) return order; // another request marked it paid first

  await finishPaidOrder(updated, { notifyOwner: true });
  return updated;
}

/**
 * After an order becomes paid: keep the held stock (or take it now if the hold ran out),
 * email the customer their confirmation, and warn the owner about low stock.
 */
async function finishPaidOrder(order: Order, { notifyOwner }: { notifyOwner: boolean }) {
  const stock = await secretClient().rpc("commit_order_stock", { p_order_id: order.id });
  if (stock.error) console.error("Could not update stock for order", order.id, stock.error);
  else refreshShop();
  const lowStock = ((stock.data ?? []) as StockRow[]).filter(
    (r) => r.oversold || (r.stock_left !== null && r.stock_left <= LOW_STOCK_LEVEL),
  );

  const results = await Promise.allSettled([
    notifyOwner ? sendNewOrderNotification(order) : null,
    sendOrderConfirmation(order),
    lowStock.length ? sendLowStockAlert(order, lowStock) : null,
  ]);
  results.forEach((r) => r.status === "rejected" && console.error(r.reason));
}

/**
 * The customer paid by UPI QR and entered their 12-digit UTR. The order becomes
 * "Payment pending", its pieces stay held, and the owner is emailed to check their bank.
 */
export async function submitUpiPayment(orderId: string, utr: string) {
  if (!UTR_PATTERN.test(utr)) throw new CheckoutError("Please enter the 12-digit UPI transaction ID (UTR).");
  const db = secretClient();

  const { data: updated, error } = await db
    .from("orders")
    .update({ status: "payment_pending", upi_utr: utr, payment_submitted_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("payment_method", "upi_qr")
    .in("status", ["awaiting_payment", "payment_failed"])
    .select("*")
    .maybeSingle<Order & { stock_reserved: boolean }>();
  if (error?.code === "23505") {
    throw new CheckoutError("This UTR has already been used for another order. Please check the number.");
  }
  if (error) throw error;
  if (!updated) throw new CheckoutError("This order can't take a UPI payment. It may already be paid or cancelled.");

  // If the customer took longer than the 20-minute hold, hold the pieces again now. If one sold
  // out meanwhile, the order still goes ahead (they've paid) and the low-stock email flags it.
  if (!updated.stock_reserved) {
    const again = await db.rpc("reserve_order_stock", { p_order_id: orderId });
    if (again.error && again.error.message !== "OUT_OF_STOCK") console.error("Could not re-hold stock", orderId, again.error);
  }
  // Keep holding until the owner marks it paid or cancels it.
  await db.from("orders").update({ reserved_until: null }).eq("id", orderId);
  refreshShop();

  try {
    await sendNewOrderNotification(updated);
  } catch (err) {
    console.error(err);
  }
  return updated;
}

/** The owner checked their bank and found the UPI payment. Only now is the customer emailed. */
export async function markUpiOrderPaid(orderId: string) {
  const { data: updated, error } = await secretClient()
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", orderId)
    .eq("status", "payment_pending")
    .select("*")
    .maybeSingle<Order>();
  if (error) throw error;
  if (!updated) return null; // already marked
  await finishPaidOrder(updated, { notifyOwner: false });
  return updated;
}

/** The owner couldn't find the UPI payment: cancel the order and put its pieces back. */
export async function rejectUpiPayment(orderId: string) {
  const db = secretClient();
  const { data, error } = await db
    .from("orders")
    .update({ status: "cancelled" })
    .eq("id", orderId)
    .eq("status", "payment_pending")
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return;
  const released = await db.rpc("release_order_stock", { p_order_id: orderId });
  if (released.error) throw released.error;
  refreshShop();
}
