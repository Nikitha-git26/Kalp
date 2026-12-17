import type { Metadata } from "next";
import { POLICIES_UPDATED, TextPage } from "@/components/TextPage";
import { site } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy policy" };

export default function PrivacyPolicyPage() {
  return (
    <TextPage title="Privacy policy" updated={POLICIES_UPDATED}>
      <p>
        This policy explains how {site.fullName}, owned by {site.owner} ({site.location}) (“Kalp”, “we”), collects and
        uses your personal information when you visit or buy from this website.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name, phone number and email address.</li>
        <li>If you send a gift: the recipient&apos;s name, phone number and delivery address.</li>
        <li>Your delivery address, PIN code and preferred delivery date.</li>
        <li>The personal note you write and the occasion you choose for a letter.</li>
        <li>Your order details and payment status.</li>
      </ul>
      <p>
        We do not see or store your card number, UPI PIN or bank details. Payments are processed securely by Razorpay
        under their own privacy policy.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To prepare, pack and deliver your order, including writing your note or letter.</li>
        <li>To send you order confirmations and shipping updates by email.</li>
        <li>To contact you or the recipient about the delivery.</li>
        <li>To handle returns, refunds and questions.</li>
        <li>To keep records required by law, for example for tax.</li>
      </ul>
      <p>We never sell your information, and we do not send marketing emails without your permission.</p>

      <h2>Who we share it with</h2>
      <p>We share only what is needed with the services that help us run the shop:</p>
      <ul>
        <li>Razorpay, to process payments.</li>
        <li>Courier partners, to deliver your order (name, phone number and address).</li>
        <li>Supabase, which securely stores our product and order database.</li>
        <li>Resend, which sends our order emails.</li>
        <li>Netlify, which hosts this website.</li>
      </ul>
      <p>We may also share information if required by law.</p>

      <h2>Cookies and storage</h2>
      <p>
        We do not use advertising cookies. Your shopping bag is saved in your own browser so it&apos;s still there when you
        come back. Razorpay may use cookies during payment.
      </p>

      <h2>How long we keep it</h2>
      <p>We keep order records for as long as needed to serve you and to meet legal and tax requirements.</p>

      <h2>Your choices</h2>
      <p>
        You can ask us to see, correct or delete your personal information by emailing{" "}
        <a href={`mailto:${site.email}`}>{site.email}</a>. We may need to keep some records where the law requires it.
      </p>

      <h2>Changes</h2>
      <p>We may update this policy from time to time. The date at the top shows when it last changed.</p>

      <h2>Contact</h2>
      <p>
        {site.fullName} · {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · {site.phoneDisplay}
      </p>
    </TextPage>
  );
}
