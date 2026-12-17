import "server-only";
import { Resend } from "resend";
import { site, whatsappUrl } from "./config";
import { formatDate, formatDateTime } from "./dates";
import { formatINR } from "./pricing";
import { LOW_STOCK_LEVEL, orderCode, orderStatusLabel, paymentMethodLabel, type Order, type StockRow } from "./types";

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

async function send(to: string, subject: string, html: string, replyTo?: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`RESEND_API_KEY is missing, so the email "${subject}" was not sent.`);
    return;
  }
  const { error } = await new Resend(apiKey).emails.send({
    from: process.env.EMAIL_FROM || "Kalp Studioo <onboarding@resend.dev>",
    to,
    subject,
    html,
    replyTo,
  });
  if (error) throw new Error(`Email "${subject}" to ${to} failed: ${error.message}`);
}

// Never put customer text into an email without escaping it.
const esc = (s: string | null | undefined) =>
  (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const layout = (title: string, body: string) => `<!doctype html>
<html><body style="margin:0;background:#f6f3ee;font-family:Georgia,'Times New Roman',serif;color:#2b2724">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <p style="text-align:center;font-size:28px;letter-spacing:4px;margin:0">KALP</p>
  <p style="text-align:center;font-size:10px;letter-spacing:6px;color:#7b716b;margin:2px 0 28px">STUDIOO</p>
  <div style="background:#fbf9f6;border:1px solid #e7dfd5;border-radius:16px;padding:28px 24px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6">
    <h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;margin:0 0 16px">${title}</h1>
    ${body}
  </div>
  <p style="text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#7b716b;margin-top:20px">
    ${esc(site.fullName)} · ${esc(site.location)}<br>${esc(site.email)} · ${esc(site.phoneDisplay)}
  </p>
</div></body></html>`;

const row = (label: string, value: string) =>
  `<tr><td style="padding:4px 12px 4px 0;color:#7b716b;vertical-align:top;white-space:nowrap">${label}</td><td style="padding:4px 0">${value}</td></tr>`;

const section = (title: string, content: string) =>
  `<h2 style="font-family:Georgia,serif;font-weight:normal;font-size:17px;margin:24px 0 8px;border-bottom:1px solid #e7dfd5;padding-bottom:6px">${title}</h2>${content}`;

function itemsTable(order: Order) {
  const lines = order.items
    .map(
      (i) => `<tr>
        <td style="padding:6px 0">${esc(i.name)} × ${i.quantity}${
          i.includes?.length ? `<br><span style="color:#7b716b;font-size:12px">${esc(i.includes.join(", "))}</span>` : ""
        }</td>
        <td style="padding:6px 0;text-align:right;white-space:nowrap">${formatINR(i.line_total)}</td></tr>`,
    )
    .join("");
  return `<table style="width:100%;border-collapse:collapse">${lines}
    <tr><td style="padding:8px 0 2px;border-top:1px solid #e7dfd5;color:#7b716b">Subtotal</td><td style="padding:8px 0 2px;border-top:1px solid #e7dfd5;text-align:right">${formatINR(order.subtotal)}</td></tr>
    <tr><td style="padding:2px 0;color:#7b716b">Shipping</td><td style="padding:2px 0;text-align:right">${order.shipping ? formatINR(order.shipping) : "Free"}</td></tr>
    <tr><td style="padding:6px 0;font-weight:bold">Total</td><td style="padding:6px 0;text-align:right;font-weight:bold">${formatINR(order.total)}</td></tr>
  </table>`;
}

function noteBlock(order: Order) {
  const parts = [];
  if (order.note) parts.push(`<p style="white-space:pre-wrap;background:#f3dfdb;border-radius:10px;padding:12px;margin:0 0 8px">${esc(order.note)}</p>`);
  if (order.letter_for_me) parts.push(`<p style="margin:0"><strong>Write the letter for me:</strong> yes, occasion: ${esc(order.letter_occasion)}</p>`);
  return parts.length ? section("Personal note", parts.join("")) : "";
}

function deliveryBlock(order: Order) {
  return section(
    order.is_gift ? "Gift recipient &amp; delivery address" : "Delivery address",
    `<p style="margin:0">${esc(order.recipient_name)} · ${esc(order.recipient_phone)}<br>
      ${esc(order.address_line1)}${order.address_line2 ? `<br>${esc(order.address_line2)}` : ""}<br>
      ${esc(order.city)}, ${esc(order.state)} – ${esc(order.pincode)}</p>
      <p style="margin:8px 0 0"><strong>Preferred delivery date:</strong> ${order.delivery_date ? formatDate(order.delivery_date) : "No preference"}</p>`,
  );
}

/** Tells the shop owner about a new order: paid by Razorpay, or UPI QR waiting for a bank check. */
export async function sendNewOrderNotification(order: Order) {
  const to = process.env.ORDER_NOTIFICATION_EMAIL || site.email;
  const code = orderCode(order.order_number);
  const upiPending = order.status === "payment_pending";
  const html = layout(
    `New order ${code}`,
    `${
      upiPending
        ? `<p style="background:#f3dfdb;border-radius:10px;padding:12px;margin:0 0 16px"><strong>Check your bank before packing.</strong>
           The customer says they paid <strong>${formatINR(order.total)}</strong> by UPI with transaction ID (UTR)
           <strong>${esc(order.upi_utr)}</strong>. When you've found it, open the order and tap <strong>Mark as paid</strong>.
           The customer is only emailed after that.</p>`
        : ""
    }<table>${row("Total", `<strong>${formatINR(order.total)}</strong>`)}
      ${row("Payment", `${esc(orderStatusLabel[order.status])} · ${esc(paymentMethodLabel[order.payment_method ?? "razorpay"])}`)}
      ${order.razorpay_payment_id ? row("Razorpay ID", esc(order.razorpay_payment_id)) : ""}
      ${order.upi_utr ? row("UPI UTR", `<strong>${esc(order.upi_utr)}</strong>`) : ""}
      ${row("Placed", order.paid_at ? formatDateTime(order.paid_at) : formatDateTime(order.created_at))}</table>
    ${section("Items", itemsTable(order))}
    ${noteBlock(order)}
    ${section(
      "Buyer",
      `<p style="margin:0">${esc(order.buyer_name)}<br>${esc(order.buyer_phone)}<br>${esc(order.buyer_email)}</p>
       <p style="margin:8px 0 0"><strong>This is a gift:</strong> ${order.is_gift ? "Yes" : "No"}</p>`,
    )}
    ${deliveryBlock(order)}
    <p style="margin-top:24px"><a href="${siteUrl()}/admin/orders/${order.id}" style="color:#a8726b">Open this order in your admin page →</a></p>`,
  );
  await send(to, `New order ${code} · ${formatINR(order.total)} · ${orderStatusLabel[order.status]}`, html, order.buyer_email);
}

/** Thanks the customer and confirms what they bought. */
export async function sendOrderConfirmation(order: Order) {
  const code = orderCode(order.order_number);
  const html = layout(
    `Thank you, ${esc(order.buyer_name.split(" ")[0])}!`,
    `<p style="margin:0 0 8px">Your order <strong>${code}</strong> is confirmed and paid. We'll pack it with care and send you the tracking details once it's on its way.</p>
    ${section("Your order", itemsTable(order))}
    ${noteBlock(order)}
    ${deliveryBlock(order)}
    <p style="margin-top:24px">Questions? Just reply to this email or <a href="${whatsappUrl(`Hi Kalp! About my order ${code}`)}" style="color:#a8726b">message us on WhatsApp</a>.</p>`,
  );
  await send(order.buyer_email, `Your Kalp order ${code} is confirmed`, html, site.email);
}

/** Lets the customer know their order has shipped. */
export async function sendShippedEmail(order: Order) {
  const code = orderCode(order.order_number);
  const html = layout(
    "Your gift is on its way",
    `<p style="margin:0 0 12px">Good news! Order <strong>${code}</strong> has been shipped.</p>
    <table>${order.courier ? row("Courier", esc(order.courier)) : ""}${row("Tracking number", `<strong>${esc(order.tracking_number)}</strong>`)}</table>
    ${deliveryBlock(order)}
    <p style="margin-top:24px">Thank you for gifting with Kalp.</p>`,
  );
  await send(order.buyer_email, `Your Kalp order ${code} has shipped`, html, site.email);
}

/** Warns the shop owner that a product is running low (or sold more than was in stock). */
export async function sendLowStockAlert(order: Order, rows: StockRow[]) {
  const to = process.env.ORDER_NOTIFICATION_EMAIL || site.email;
  const lines = rows
    .map((r) => {
      const status = r.oversold
        ? `<strong style="color:#a8726b">Oversold!</strong> There wasn't enough stock for this order. Please check before packing.`
        : r.stock_left === 0
          ? "<strong>Sold out</strong> (now shows “Out of stock” on the shop)"
          : `<strong>${r.stock_left} left</strong>`;
      return `<tr><td style="padding:6px 12px 6px 0">${esc(r.product_name)}</td><td style="padding:6px 0">${status}</td></tr>`;
    })
    .join("");
  const html = layout(
    "Stock is running low",
    `<p style="margin:0 0 12px">After order <strong>${orderCode(order.order_number)}</strong>, these products have ${LOW_STOCK_LEVEL} or fewer pieces left:</p>
    <table>${lines}</table>
    <p style="margin-top:24px"><a href="${siteUrl()}/admin/products?filter=low" style="color:#a8726b">Update stock in your admin page →</a></p>`,
  );
  const names = rows.map((r) => r.product_name).join(", ");
  await send(to, `Low stock: ${names}`, html);
}
