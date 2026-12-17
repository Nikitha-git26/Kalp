import { z } from "zod";
import { NOTE_MAX_LENGTH, occasions } from "./config";

const text = (label: string, max = 120) =>
  z.string().trim().min(1, `Please enter ${label}`).max(max, `${label} is too long`);

// Indian mobile numbers, with or without +91. Stored as the 10 digits.
export const normalisePhone = (v: string) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");

const phone = (label: string) =>
  z
    .string()
    .transform(normalisePhone)
    .pipe(z.string().regex(/^[6-9]\d{9}$/, `Please enter a valid 10-digit ${label}`));

export const checkoutSchema = z
  .object({
    lines: z
      .array(
        z.object({
          kind: z.enum(["product", "combo"]),
          id: z.uuid(),
          quantity: z.int().min(1).max(10),
        }),
      )
      .min(1, "Your bag is empty")
      .max(30),
    note: z.string().trim().max(NOTE_MAX_LENGTH, `Your note can be up to ${NOTE_MAX_LENGTH} characters`),
    letterForMe: z.boolean(),
    occasion: z.union([z.enum(occasions), z.literal("")]),

    buyerName: text("your name"),
    buyerPhone: phone("phone number"),
    buyerEmail: z.email("Please enter a valid email address").max(200),

    isGift: z.boolean(),
    recipientName: z.string().trim().max(120),
    recipientPhone: z.string(),

    addressLine1: text("the address", 200),
    addressLine2: z.string().trim().max(200),
    city: text("the city", 80),
    state: text("the state", 80),
    pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Please enter a valid 6-digit PIN code"),
    deliveryDate: z.union([z.iso.date("Please choose a valid date"), z.literal("")]),
    paymentMethod: z.enum(["razorpay", "upi_qr"], "Please choose how you'd like to pay"),
  })
  .superRefine((v, ctx) => {
    if (v.letterForMe && !v.occasion) {
      ctx.addIssue({ code: "custom", path: ["occasion"], message: "Please choose the occasion for your letter" });
    }
    if (v.isGift) {
      if (!v.recipientName) ctx.addIssue({ code: "custom", path: ["recipientName"], message: "Please enter the recipient's name" });
      const r = phone("recipient phone number").safeParse(v.recipientPhone);
      if (!r.success) ctx.addIssue({ code: "custom", path: ["recipientPhone"], message: r.error.issues[0].message });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;
