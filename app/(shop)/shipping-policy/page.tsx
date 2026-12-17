import type { Metadata } from "next";
import Link from "next/link";
import { POLICIES_UPDATED, TextPage } from "@/components/TextPage";
import { MIN_DELIVERY_DAYS, shipping, site } from "@/lib/config";
import { formatINR } from "@/lib/pricing";

export const metadata: Metadata = { title: "Shipping policy" };

export default function ShippingPolicyPage() {
  return (
    <TextPage title="Shipping policy" updated={POLICIES_UPDATED}>
      <p>
        {site.fullName} ships from Bengaluru, Karnataka to addresses across India. We do not ship outside India at the
        moment.
      </p>

      <h2>Shipping charges</h2>
      <ul>
        <li>A flat shipping fee of {formatINR(shipping.flatFee)} applies to every order.</li>
        <li>Shipping is free on orders of {formatINR(shipping.freeFrom)} or more.</li>
        <li>The exact shipping charge is shown in your bag and at checkout before you pay.</li>
      </ul>

      <h2>Processing time</h2>
      <p>
        Orders are packed by hand and dispatched within 1–2 working days of payment. Personalised items such as
        handwritten letters may need an extra day.
      </p>

      <h2>Delivery time</h2>
      <ul>
        <li>Bengaluru: 2–4 working days after dispatch.</li>
        <li>Rest of India: 5–8 working days after dispatch.</li>
        <li>Remote areas may take a little longer depending on the courier.</li>
      </ul>
      <p>
        You can choose a preferred delivery date at checkout (at least {MIN_DELIVERY_DAYS} days from the order date). We
        do our best to meet it, but delivery dates depend on our courier partners and are not guaranteed.
      </p>

      <h2>Flowers</h2>
      <ul>
        <li>Fresh flower bouquets are delivered only within Bengaluru and the nearby PIN codes we list at checkout.</li>
        <li>Dried and preserved flower bouquets are shipped across India.</li>
      </ul>

      <h2>Tracking</h2>
      <p>
        Once your order is dispatched, we email you the courier name and tracking number. If you haven&apos;t received
        it, please <Link href="/contact">contact us</Link>.
      </p>

      <h2>Delivery issues</h2>
      <p>
        Please make sure the address, PIN code and phone number are correct. If a parcel is returned because of an
        incorrect address or because the recipient could not be reached, we may charge the shipping cost again to
        re-send it. If your parcel arrives damaged, see our <Link href="/returns">returns and refunds policy</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        {site.fullName} · {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · {site.phoneDisplay}
      </p>
    </TextPage>
  );
}
