import type { Metadata } from "next";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { instagramUrl, site, whatsappUrl } from "@/lib/config";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with Kalp on WhatsApp, Instagram or email." };

export default function ContactPage() {
  return (
    <div className="container-page max-w-2xl py-12 text-center md:py-20">
      <p className="eyebrow">We&apos;re here to help</p>
      <h1 className="mt-3 font-serif text-5xl">Contact us</h1>
      <p className="mx-auto mt-4 max-w-md leading-relaxed text-muted">
        Questions about an order, a custom gift or a delivery date? Message us. We usually reply within a few hours.
      </p>

      <div className="mt-10 space-y-4">
        <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25d366] py-4 text-white hover:bg-[#1fb757]">
          <WhatsAppIcon /> Chat on WhatsApp
        </a>
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline w-full py-4">
          Instagram @{site.instagramHandle}
        </a>
      </div>

      <dl className="mt-12 space-y-4 rounded-3xl bg-cream p-6 text-left ring-1 ring-line">
        <div>
          <dt className="label">Email</dt>
          <dd><a href={`mailto:${site.email}`} className="underline underline-offset-4">{site.email}</a></dd>
        </div>
        <div>
          <dt className="label">Phone / WhatsApp</dt>
          <dd><a href={`tel:+${site.whatsappNumber}`} className="underline underline-offset-4">{site.phoneDisplay}</a></dd>
        </div>
        <div>
          <dt className="label">Based in</dt>
          <dd>{site.location}</dd>
        </div>
        <div>
          <dt className="label">Business</dt>
          <dd>{site.fullName}, owned by {site.owner} (sole proprietor)</dd>
        </div>
      </dl>
    </div>
  );
}
