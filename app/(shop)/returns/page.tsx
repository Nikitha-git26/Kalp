import type { Metadata } from "next";
import { POLICIES_UPDATED, TextPage } from "@/components/TextPage";
import { site } from "@/lib/config";

export const metadata: Metadata = { title: "Returns & refunds" };

export default function ReturnsPage() {
  return (
    <TextPage title="Returns & refunds" updated={POLICIES_UPDATED}>
      <p>
        Every Kalp order is checked and packed by hand. If something isn&apos;t right, we&apos;re here to help. Please
        read this policy before you order.
      </p>

      <h2>Jewellery</h2>
      <p>We offer an exchange or a refund for jewellery only if:</p>
      <ul>
        <li>the item arrived damaged, or</li>
        <li>you received the wrong item.</li>
      </ul>
      <p>To be eligible, you must:</p>
      <ul>
        <li>contact us within 48 hours of delivery, and</li>
        <li>share a continuous, unedited unboxing video that clearly shows the sealed package being opened and the problem with the item.</li>
      </ul>
      <p>
        We cannot accept returns for change of mind, size or preference, or for damage caused after delivery (for
        example from wear, water, perfume or improper storage).
      </p>

      <h2>Handwritten letters and flowers</h2>
      <p>
        Handwritten letters are personalised, and flowers (fresh and dried) are perishable, so they cannot be returned,
        exchanged or refunded.
      </p>

      <h2>Cancellations</h2>
      <p>
        You can cancel an order for a full refund by contacting us before it has been dispatched. Once an order has been
        dispatched it can no longer be cancelled. Letters we have already written and fresh flowers we have already
        arranged cannot be cancelled.
      </p>

      <h2>How to request an exchange or refund</h2>
      <ul>
        <li>
          Email <a href={`mailto:${site.email}`}>{site.email}</a> or WhatsApp us on {site.phoneDisplay} within 48 hours
          of delivery with your order number (for example KALP-1001), photos and the unboxing video.
        </li>
        <li>We will review your request and reply within 2 working days.</li>
        <li>If approved, we will arrange the pick-up or tell you how to send the item back. Items must be unused and in their original packaging.</li>
      </ul>

      <h2>Refunds</h2>
      <p>
        Approved refunds are made to the original payment method (UPI or card) through Razorpay within 5–7 working days
        of approval. Your bank may take a few more days to show the amount. If an exchange is not possible because the
        item is out of stock, we will refund you instead.
      </p>

      <h2>Contact</h2>
      <p>
        {site.fullName} · {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · {site.phoneDisplay}
      </p>
    </TextPage>
  );
}
