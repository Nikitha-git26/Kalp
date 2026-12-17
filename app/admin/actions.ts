"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { CATALOG_TAG } from "@/lib/catalog";
import { sendShippedEmail } from "@/lib/email";
import { markUpiOrderPaid, rejectUpiPayment } from "@/lib/orders";
import { secretClient, sessionClient } from "@/lib/supabase/clients";
import { allCategories, type Order } from "@/lib/types";

export type FormState = { error?: string; ok?: string } | null;

const BUCKET = "product-images";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "Please check the form";

const duplicateSlug = (code?: string) =>
  code === "23505" ? "Another item already uses this web address (slug). Please change the name or slug." : null;

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

export async function logOut() {
  await (await sessionClient()).auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Photos: the browser uploads straight to Supabase Storage using a one-time signed link,
// so large phone photos don't pass through the website's server.
// ---------------------------------------------------------------------------

export async function createPhotoUpload(fileName: string) {
  await requireAdmin();
  const ext = (fileName.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `uploads/${crypto.randomUUID()}.${ext}`;
  const storage = secretClient().storage.from(BUCKET);
  const { data, error } = await storage.createSignedUploadUrl(path);
  if (error) throw error;
  return { path: data.path, token: data.token, publicUrl: storage.getPublicUrl(data.path).data.publicUrl };
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

const productSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Please enter a name").max(120),
  slug: z.string().trim().max(80),
  category: z.enum(allCategories.map((c) => c.id) as [string, ...string[]], "Please choose a type"),
  price: z.coerce.number().int("Price must be a whole number of rupees").min(0, "Price can't be negative"),
  description: z.string().trim().max(2000),
  images: z.string().transform((s, ctx) => {
    try {
      return z.array(z.url()).max(10).parse(JSON.parse(s || "[]"));
    } catch {
      ctx.addIssue({ code: "custom", message: "Photos list is invalid" });
      return z.NEVER;
    }
  }),
  local_delivery_only: z.literal("on").optional(),
  sold_out: z.literal("on").optional(),
  // Empty = not counted (made to order).
  stock: z.union([z.literal(""), z.coerce.number().int("Stock must be a whole number").min(0, "Stock can't be negative")]),
  stock_original: z.string(),
  intent: z.enum(["draft", "publish"]),
  sort_order: z.coerce.number().int().default(0),
});

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, ...v } = parsed.data;

  const row: Record<string, unknown> = {
    name: v.name,
    slug: slugify(v.slug || v.name),
    category: v.category,
    price: v.price,
    description: v.description,
    images: v.images,
    local_delivery_only: v.local_delivery_only === "on",
    sold_out: v.sold_out === "on",
    is_active: v.intent === "publish",
    sort_order: v.sort_order,
  };
  // Only write stock if it was changed in the form, so a sale made while editing isn't overwritten.
  if (!id || String(v.stock) !== v.stock_original) row.stock = v.stock === "" ? null : v.stock;
  const db = secretClient();
  const { error } = id ? await db.from("products").update(row).eq("id", id) : await db.from("products").insert(row);
  if (error) return { error: duplicateSlug(error.code) ?? error.message };

  updateTag(CATALOG_TAG);
  redirect("/admin/products");
}

export async function deleteProduct(id: string): Promise<FormState> {
  await requireAdmin();
  const { error } = await secretClient().from("products").delete().eq("id", id);
  if (error?.code === "23503") {
    return { error: "This product is part of a gift box. Remove it from the gift box first, or save it as a draft to hide it." };
  }
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  redirect("/admin/products");
}

/** The quick "In stock / Out of stock" switch. */
export async function setSoldOut(id: string, soldOut: boolean) {
  await requireAdmin();
  const { error } = await secretClient().from("products").update({ sold_out: soldOut }).eq("id", id);
  if (error) throw error;
  updateTag(CATALOG_TAG);
}

/** The quick − / + stock buttons. */
export async function adjustStock(id: string, delta: number) {
  await requireAdmin();
  if (!Number.isInteger(delta) || Math.abs(delta) > 1000) throw new Error("Invalid stock change");
  const { error } = await secretClient().rpc("adjust_product_stock", { p_product_id: id, p_delta: delta });
  if (error) throw error;
  updateTag(CATALOG_TAG);
}

// ---------------------------------------------------------------------------
// Gift boxes (combos)
// ---------------------------------------------------------------------------

const comboSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Please enter a name").max(120),
  slug: z.string().trim().max(80),
  description: z.string().trim().max(2000),
  price: z.coerce.number().int("Price must be a whole number of rupees").min(0, "Price can't be negative"),
  image: z.union([z.url(), z.literal("")]),
  is_active: z.literal("on").optional(),
  sort_order: z.coerce.number().int().default(0),
});

export async function saveCombo(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = comboSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const productIds = z.array(z.uuid()).safeParse(formData.getAll("product_ids"));
  if (!productIds.success || productIds.data.length < 2) return { error: "Please choose at least two products for the gift box." };

  const { id, ...v } = parsed.data;
  const row = {
    name: v.name,
    slug: slugify(v.slug || v.name),
    description: v.description,
    price: v.price,
    image: v.image || null,
    is_active: v.is_active === "on",
    sort_order: v.sort_order,
  };
  const db = secretClient();
  const saved = id
    ? await db.from("combos").update(row).eq("id", id).select("id").single()
    : await db.from("combos").insert(row).select("id").single();
  if (saved.error) return { error: duplicateSlug(saved.error.code) ?? saved.error.message };

  const comboId = saved.data.id;
  const removed = await db.from("combo_items").delete().eq("combo_id", comboId);
  if (removed.error) return { error: removed.error.message };
  const added = await db.from("combo_items").insert(productIds.data.map((product_id) => ({ combo_id: comboId, product_id })));
  if (added.error) return { error: added.error.message };

  updateTag(CATALOG_TAG);
  redirect("/admin/combos");
}

export async function deleteCombo(id: string): Promise<FormState> {
  await requireAdmin();
  const { error } = await secretClient().from("combos").delete().eq("id", id);
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  redirect("/admin/combos");
}

// ---------------------------------------------------------------------------
// Fresh-flower PIN codes
// ---------------------------------------------------------------------------

const pincodeSchema = z.object({
  code: z.string().trim().regex(/^[0-9]{3,6}$/, "Enter a 6-digit PIN code, or the first 3 to 5 digits to cover a whole area"),
  label: z.string().trim().max(80),
});

export async function addPincode(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = pincodeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { error } = await secretClient().from("delivery_pincodes").upsert(parsed.data);
  if (error) return { error: error.message };
  updateTag(CATALOG_TAG);
  return { ok: `Added ${parsed.data.code}` };
}

export async function removePincode(code: string) {
  await requireAdmin();
  const { error } = await secretClient().from("delivery_pincodes").delete().eq("code", code);
  if (error) throw error;
  updateTag(CATALOG_TAG);
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

const shipSchema = z.object({
  id: z.uuid(),
  courier: z.string().trim().max(80),
  tracking_number: z.string().trim().min(1, "Please enter the tracking number").max(120),
  notify: z.literal("on").optional(),
});

export async function markShipped(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = shipSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { id, courier, tracking_number, notify } = parsed.data;

  const { data: order, error } = await secretClient()
    .from("orders")
    .update({ status: "shipped", courier: courier || null, tracking_number, shipped_at: new Date().toISOString() })
    .eq("id", id)
    .in("status", ["paid", "shipped"])
    .select("*")
    .maybeSingle<Order>();
  if (error) return { error: error.message };
  if (!order) return { error: "Only paid orders can be marked as shipped." };
  refresh();

  if (notify === "on") {
    try {
      await sendShippedEmail(order);
    } catch (err) {
      console.error(err);
      return { ok: "Saved, but the email to the customer could not be sent." };
    }
  }
  return { ok: notify === "on" ? "Marked as shipped and the customer was emailed." : "Marked as shipped." };
}

export async function setOrderStatus(id: string, status: "delivered" | "cancelled" | "paid") {
  await requireAdmin();
  // "paid" here only undoes a mistaken "shipped"/"delivered"/"cancelled" on an order that was really paid.
  const db = secretClient();
  const { error } = await db.from("orders").update({ status }).eq("id", id).not("paid_at", "is", null);
  if (error) throw error;

  // A cancelled order's pieces go back into stock; un-cancelling takes them again.
  if (status === "cancelled" || status === "paid") {
    const stock = await db.rpc(status === "cancelled" ? "release_order_stock" : "commit_order_stock", { p_order_id: id });
    if (stock.error) throw stock.error;
    updateTag(CATALOG_TAG);
  }
  refresh();
}

// ---------------------------------------------------------------------------
// UPI QR payments
// ---------------------------------------------------------------------------

/** You found the money in your bank: mark the order paid and email the customer. */
export async function confirmUpiPayment(id: string) {
  await requireAdmin();
  await markUpiOrderPaid(z.uuid().parse(id));
  refresh();
}

/** The money never arrived: cancel the order and put its pieces back in stock. */
export async function rejectUpi(id: string) {
  await requireAdmin();
  await rejectUpiPayment(z.uuid().parse(id));
  refresh();
}

// ---------------------------------------------------------------------------
// Payment settings
// ---------------------------------------------------------------------------

const settingsSchema = z.object({
  razorpay_enabled: z.literal("on").optional(),
  upi_enabled: z.literal("on").optional(),
  upi_id: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/, "Please enter a valid UPI ID, like 8838491590@ibl"),
  upi_payee_name: z.string().trim().min(1, "Please enter the name shown to customers").max(60),
  upi_qr_image: z.union([z.url(), z.literal("")]),
});

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const v = parsed.data;
  if (v.upi_enabled === "on" && !v.upi_qr_image) {
    return { error: "Please upload your UPI QR image before turning on “Pay by UPI QR”." };
  }

  const { error } = await secretClient()
    .from("shop_settings")
    .upsert({
      id: 1,
      razorpay_enabled: v.razorpay_enabled === "on",
      upi_enabled: v.upi_enabled === "on",
      upi_id: v.upi_id,
      upi_payee_name: v.upi_payee_name,
      upi_qr_image: v.upi_qr_image || null,
      updated_at: new Date().toISOString(),
    });
  if (error) {
    return {
      error: error.code === "42P01" || error.code === "PGRST205"
        ? "Run supabase/003_upi_qr.sql in Supabase first (see README)."
        : error.message,
    };
  }
  updateTag(CATALOG_TAG);
  const off = v.razorpay_enabled !== "on" && v.upi_enabled !== "on";
  return { ok: off ? "Saved. Both payment options are off, so customers can't check out." : "Saved." };
}
