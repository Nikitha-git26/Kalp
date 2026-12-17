import { NextResponse } from "next/server";
import { z } from "zod";
import { confirmPayment } from "@/lib/orders";
import { paymentSignatureValid } from "@/lib/razorpay";

const bodySchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

// Step 2 of paying: Razorpay Checkout hands us a signed receipt. Check it, then confirm with Razorpay.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment details" }, { status: 400 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  if (!paymentSignatureValid(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }

  try {
    const order = await confirmPayment(razorpay_order_id, razorpay_payment_id);
    return NextResponse.json({ orderId: order.id });
  } catch (err) {
    console.error("Payment verification failed:", err);
    return NextResponse.json(
      { error: "We received your payment details but couldn't confirm them yet. Please contact us and we'll sort it out." },
      { status: 500 },
    );
  }
}
