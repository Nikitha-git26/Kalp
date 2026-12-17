import Image from "next/image";
import Link from "next/link";
import { ComboCard, ProductCard } from "@/components/ProductCard";
import { getCatalog } from "@/lib/catalog";
import { instagramUrl, site } from "@/lib/config";
import { formatINR } from "@/lib/pricing";
import { comboOutOfStock, inStockFirst, isJewellery, isOutOfStock, jewelleryCategories } from "@/lib/types";

export default async function HomePage() {
  const { products, combos: allCombos } = await getCatalog();
  const jewellery = inStockFirst(products.filter((p) => isJewellery(p.category)), isOutOfStock);
  const combos = inStockFirst(allCombos, comboOutOfStock);
  const letter = products.find((p) => p.category === "letters");
  const bouquets = products.filter((p) => p.category === "bouquets");
  const lowestBouquet = bouquets.length ? Math.min(...bouquets.map((b) => b.price)) : null;

  return (
    <>
      {/* Hero */}
      <section className="container-page grid items-center gap-10 pb-16 pt-10 md:grid-cols-2 md:py-24">
        <div className="order-2 text-center md:order-1 md:text-left">
          <p className="eyebrow">Jewellery · Letters · Flowers</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] md:text-7xl">
            For the moments
            <br />
            <em className="text-rose">that matter.</em>
          </h1>
          <p className="mx-auto mt-6 max-w-md leading-relaxed text-muted md:mx-0">
            Choose a delicate piece of jewellery, a handwritten letter, a bouquet of flowers, or all three. Add your own
            note, and we&apos;ll pack it with care and deliver it across India.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row md:justify-start">
            <Link href="/shop" className="btn btn-primary">
              Shop jewellery
            </Link>
            <Link href="#gift-boxes" className="btn btn-outline">
              See gift boxes
            </Link>
          </div>
        </div>
        <div className="order-1 mx-auto w-full max-w-sm md:order-2 md:max-w-md">
          <div className="relative aspect-square overflow-hidden rounded-[2.5rem] bg-[#f4f1ec] shadow-[0_30px_60px_-30px_rgba(168,114,107,0.45)]">
            <Image src="/logo.png" alt={site.fullName} fill sizes="(min-width: 768px) 28rem, 90vw" className="object-cover" preload />
          </div>
        </div>
      </section>

      {products.length === 0 && (
        <p className="container-page rounded-2xl bg-blush/50 p-6 text-center text-sm">
          The shop is empty right now. Once Supabase is connected, your products will appear here.
        </p>
      )}

      {/* Combo gift boxes */}
      {combos.length > 0 && (
        <section id="gift-boxes" className="scroll-mt-20 bg-cream py-16 md:py-24">
          <div className="container-page">
            <SectionHeading eyebrow="Ready to gift" title="Gift boxes" subtitle="Thoughtful combinations, beautifully packed, for a little less than buying each piece separately." />
            <div className="grid gap-6 md:grid-cols-3">
              {combos.map((c) => (
                <ComboCard key={c.id} combo={c} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shop by type */}
      <section className="container-page py-16 md:py-24">
        <SectionHeading eyebrow="Minimalist jewellery" title="Shop by type" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {jewelleryCategories.map((c) => (
            <Link
              key={c.id}
              href={`/shop?type=${c.id}`}
              className="flex aspect-[4/3] items-center justify-center rounded-2xl bg-blush/50 font-serif text-2xl transition hover:bg-blush"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Jewellery */}
      {jewellery.length > 0 && (
        <section className="container-page pb-16 md:pb-24">
          <SectionHeading eyebrow="Loved by you" title="Delicate everyday pieces" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {jewellery.slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href="/shop" className="btn btn-outline">
              View all jewellery
            </Link>
          </div>
        </section>
      )}

      {/* Gift add-ons */}
      <section className="bg-blush/40 py-16 md:py-24">
        <div className="container-page grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="eyebrow">Make it personal</p>
            <h2 className="mt-3 font-serif text-4xl md:text-5xl">Add a letter. Add flowers.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-muted">
              Pair any piece with a handwritten letter sealed in wax, and a bouquet of fresh flowers (Bengaluru) or
              dried flowers that last for months (all of India).
            </p>
            <Link href="/gift-add-ons" className="btn btn-primary mt-8">
              Explore gift add-ons
            </Link>
          </div>
          <ul className="space-y-4">
            {letter && (
              <AddOnRow title="Handwritten letter" detail="Your words, or we write it for you" price={formatINR(letter.price)} />
            )}
            {lowestBouquet !== null && (
              <AddOnRow title="Flower bouquets" detail="Fresh in Bengaluru, dried across India" price={`From ${formatINR(lowestBouquet)}`} />
            )}
            <AddOnRow title="Your personal note" detail="Up to 300 characters on a little card" price="Free" />
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16 md:py-24">
        <SectionHeading eyebrow="How it works" title="Gifting, made gentle" />
        <ol className="grid gap-8 text-center md:grid-cols-3">
          {[
            ["Choose", "A piece of jewellery, a letter, flowers, or a ready-made gift box."],
            ["Write your note", "Tell them what they mean to you, or let us write the letter for you."],
            ["We deliver", "Packed by hand in Bengaluru and delivered to their door anywhere in India."],
          ].map(([title, text], i) => (
            <li key={title}>
              <span className="font-serif text-5xl text-gold-soft">{i + 1}</span>
              <h3 className="mt-2 font-serif text-2xl">{title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Instagram */}
      <section className="container-page">
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-3xl bg-ink px-6 py-14 text-center text-cream transition hover:bg-[#3a3531]"
        >
          <p className="eyebrow text-gold-soft">Follow along</p>
          <p className="mt-3 font-serif text-3xl md:text-4xl">@{site.instagramHandle}</p>
          <p className="mt-2 text-sm text-cream/70">New pieces, gifting ideas and little love stories.</p>
        </a>
      </section>
    </>
  );
}

function SectionHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-10 text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-3 font-serif text-4xl md:text-5xl">{title}</h2>
      {subtitle && <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">{subtitle}</p>}
    </div>
  );
}

function AddOnRow({ title, detail, price }: { title: string; detail: string; price: string }) {
  return (
    <li className="flex items-center justify-between gap-4 rounded-2xl bg-cream px-5 py-4">
      <div>
        <p className="font-serif text-xl">{title}</p>
        <p className="text-sm text-muted">{detail}</p>
      </div>
      <p className="shrink-0 text-sm">{price}</p>
    </li>
  );
}
