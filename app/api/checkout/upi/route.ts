import { NextResponse } from "next/server";
import { z } from "zod";
import { CheckoutError, submitUpiPayment } from "@/lib/orders";
import { UTR_PATTERN } from "@/lib/types";

const bodySchema = z.object({
  orderId: z.uuid(),
  utr: z.string().trim().regex(UTR_PATTERN, "Please enter the 12-digit UPI transaction ID (UTR)."),
});

// UPI QR: the customer paid in their UPI app and now tells us the transaction ID (UTR).
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  try {
    await submitUpiPayment(parsed.data.orderId, parsed.data.utr);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("UPI payment submission failed:", err);
    return NextResponse.json(
      { error: "Sorry, we couldn't save your payment details. Please message us on WhatsApp with your UTR." },
      { status: 500 },
    );
  }
}
