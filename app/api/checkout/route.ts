import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/checkout-schema";
import { CheckoutError, createOrder } from "@/lib/orders";

// Step 1 of paying: save the order and open a Razorpay order for the amount the server calculated.
export async function POST(request: Request) {
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message, field: issue.path.join(".") }, { status: 400 });
  }

  try {
    return NextResponse.json(await createOrder(parsed.data));
  } catch (err) {
    if (err instanceof CheckoutError) return NextResponse.json({ error: err.message }, { status: 400 });
    console.error("Checkout failed:", err);
    return NextResponse.json(
      { error: "Sorry, we couldn't start the payment. Please try again, or message us on WhatsApp." },
      { status: 500 },
    );
  }
}
