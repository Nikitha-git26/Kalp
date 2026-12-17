import Link from "next/link";
import { instagramUrl, site, whatsappUrl } from "@/lib/config";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-cream">
      <div className="container-page grid gap-10 py-14 text-sm md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-serif text-3xl tracking-[0.12em]">KALP</p>
          <p className="mt-3 max-w-sm leading-relaxed text-muted">{site.tagline} Packed with care in Bengaluru and delivered across India.</p>
          <div className="mt-5 flex gap-4">
            <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-rose">
              Instagram @{site.instagramHandle}
            </a>
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="hover:text-rose">
              WhatsApp
            </a>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-4">Shop</p>
          <ul className="space-y-2.5">
            <li><Link href="/shop" className="hover:text-rose">All jewellery</Link></li>
            <li><Link href="/gift-add-ons" className="hover:text-rose">Letters &amp; bouquets</Link></li>
            <li><Link href="/#gift-boxes" className="hover:text-rose">Gift boxes</Link></li>
            <li><Link href="/about" className="hover:text-rose">About Kalp</Link></li>
            <li><Link href="/contact" className="hover:text-rose">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">Policies</p>
          <ul className="space-y-2.5">
            <li><Link href="/shipping-policy" className="hover:text-rose">Shipping policy</Link></li>
            <li><Link href="/returns" className="hover:text-rose">Returns &amp; refunds</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-rose">Privacy policy</Link></li>
            <li><Link href="/terms" className="hover:text-rose">Terms &amp; conditions</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-muted">
        © {site.fullName} · {site.location}
      </div>
    </footer>
  );
}
