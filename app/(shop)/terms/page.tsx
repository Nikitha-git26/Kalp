import type { Metadata } from "next";
import Link from "next/link";
import { POLICIES_UPDATED, TextPage } from "@/components/TextPage";
import { site } from "@/lib/config";

export const metadata: Metadata = { title: "Terms & conditions" };

export default function TermsPage() {
  return (
    <TextPage title="Terms & conditions" updated={POLICIES_UPDATED}>
      <p>
        This website is operated by {site.owner}, sole proprietor of {site.fullName}, {site.location}. By using this
        website or placing an order, you agree to these terms.
      </p>

      <h2>Products</h2>
      <ul>
        <li>
          We try to show our jewellery, letters and flowers as accurately as possible. Small differences in colour or
          finish can happen because of screens and because many items are handmade.
        </li>
        <li>Flowers are seasonal. If a particular flower isn&apos;t available, we will use similar flowers of equal or higher value.</li>
        <li>Products are subject to availability. If we can&apos;t fulfil an order, we will refund you in full.</li>
      </ul>

      <h2>Prices and payment</h2>
      <ul>
        <li>All prices are in Indian Rupees (₹). Shipping charges are shown before you pay.</li>
        <li>
          We accept UPI and debit or credit cards through Razorpay, and direct UPI payments to our UPI QR code. We do not
          offer cash on delivery.
        </li>
        <li>For direct UPI payments, your order is confirmed once we have checked that the payment reached our account.</li>
        <li>An order is confirmed only after payment is successfully received and verified.</li>
        <li>If a price is shown incorrectly because of an error, we may cancel the order and refund you in full.</li>
      </ul>

      <h2>Personal notes and letters</h2>
      <p>
        You are responsible for the content of your notes and letters. We may decline to write content that is abusive,
        hateful, unlawful or harmful, and refund that part of the order.
      </p>

      <h2>Shipping, returns and cancellations</h2>
      <p>
        Delivery is covered by our <Link href="/shipping-policy">shipping policy</Link>. Returns, refunds and cancellations
        are covered by our <Link href="/returns">returns and refunds policy</Link>.
      </p>

      <h2>Your information</h2>
      <p>
        We use your information as described in our <Link href="/privacy-policy">privacy policy</Link>. Please make sure
        the details you give, including the recipient&apos;s, are correct and that you have their permission to share them.
      </p>

      <h2>Intellectual property</h2>
      <p>The Kalp name, logo, photos and text on this website belong to {site.fullName} and may not be copied without permission.</p>

      <h2>Limitation of liability</h2>
      <p>
        To the extent allowed by law, our total liability for any order is limited to the amount you paid for that
        order. We are not responsible for delays caused by courier partners or events outside our control.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Any disputes are subject to the courts of Bengaluru, Karnataka.</p>

      <h2>Contact</h2>
      <p>
        {site.fullName} · {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · {site.phoneDisplay}
      </p>
    </TextPage>
  );
}
