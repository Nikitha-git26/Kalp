import { NextResponse } from "next/server";
import { confirmPayment } from "@/lib/orders";
import { webhookSignatureValid } from "@/lib/razorpay";

type WebhookEvent = {
  event: string;
  payload: { payment?: { entity: { id: string; order_id: string } } };
};

// Backup for step 2: Razorpay calls this directly, so orders are confirmed even if the
// shopper closes the page right after paying.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !webhookSignatureValid(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as WebhookEvent;
  const payment = event.payload.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    try {
      await confirmPayment(payment.order_id, payment.id);
    } catch (err) {
      console.error("Webhook could not confirm payment:", err);
      return NextResponse.json({ error: "Could not confirm payment" }, { status: 500 }); // Razorpay will retry
    }
  }
  return NextResponse.json({ ok: true });
}
