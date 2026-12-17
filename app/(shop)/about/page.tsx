import type { Metadata } from "next";
import Link from "next/link";
import { TextPage } from "@/components/TextPage";
import { site } from "@/lib/config";

export const metadata: Metadata = { title: "About Kalp", description: site.description };

export default function AboutPage() {
  return (
    <TextPage eyebrow="Our story" title="About Kalp">
      <p className="text-center font-serif text-2xl leading-relaxed">
        Kalp is for the moments that matter, the birthdays, the anniversaries, the sorrys and the just-becauses.
      </p>
      <p>
        We make gifting gentle. Choose a delicate piece of minimalist jewellery, a handwritten letter, a bouquet of
        flowers, or all three together, and add your own note for someone you love. If the words won&apos;t come, tell us
        the occasion and we&apos;ll write the letter for you.
      </p>
      <p>
        Every order is packed by hand in Bengaluru with care, wrapped in soft blush paper and finished with your note.
        We deliver fresh flowers across Bengaluru and everything else, including our dried flower bouquets, across India.
      </p>
      <p>
        Kalp Studioo is run by {site.owner} from {site.location}. We&apos;d love to hear from you, so say hello on{" "}
        <a href={`https://instagram.com/${site.instagramHandle}`} target="_blank" rel="noopener noreferrer">
          Instagram
        </a>{" "}
        or <Link href="/contact">get in touch</Link>.
      </p>
      <p className="pt-6 text-center">
        <Link href="/shop" className="btn btn-primary">
          Shop the collection
        </Link>
      </p>
    </TextPage>
  );
}
