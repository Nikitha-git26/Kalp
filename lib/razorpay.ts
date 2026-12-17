import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.razorpay.com/v1";

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay keys are missing. Check .env.local.");
  return { keyId, keySecret };
}

async function razorpay<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const { keyId, keySecret } = credentials();
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Razorpay ${path} failed: ${data?.error?.description ?? res.status}`);
  return data as T;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; receipt: string };

export type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number; // in paise
  currency: string;
  status: "created" | "authorized" | "captured" | "refunded" | "failed";
  method: string;
};

export const razorpayKeyId = () => credentials().keyId;

export const createRazorpayOrder = (amountPaise: number, receipt: string, notes: Record<string, string>) =>
  razorpay<RazorpayOrder>("/orders", { method: "POST", body: { amount: amountPaise, currency: "INR", receipt, notes } });

export const fetchPayment = (paymentId: string) => razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);

export const capturePayment = (paymentId: string, amountPaise: number) =>
  razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    body: { amount: amountPaise, currency: "INR" },
  });

function hmacMatches(payload: string, secret: string, signature: string) {
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checks the signature Razorpay Checkout returns after a successful payment. */
export const paymentSignatureValid = (orderId: string, paymentId: string, signature: string) =>
  hmacMatches(`${orderId}|${paymentId}`, credentials().keySecret, signature);

/** Checks that a webhook really came from Razorpay. */
export function webhookSignatureValid(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new Error("RAZORPAY_WEBHOOK_SECRET is missing.");
  return hmacMatches(rawBody, secret, signature);
}
