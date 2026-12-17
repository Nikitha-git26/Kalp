import Image from "next/image";

// Simple line drawings used until real photos are uploaded.
const placeholderArt: Record<string, React.ReactNode> = {
  rings: (
    <>
      <circle cx="50" cy="56" r="18" />
      <path d="M44 36l6-8 6 8-6 4z" />
    </>
  ),
  earrings: (
    <>
      <circle cx="38" cy="40" r="3" />
      <circle cx="38" cy="58" r="9" />
      <circle cx="62" cy="40" r="3" />
      <circle cx="62" cy="58" r="9" />
    </>
  ),
  necklaces: (
    <>
      <path d="M26 28c0 22 10 34 24 34s24-12 24-34" />
      <circle cx="50" cy="68" r="5" />
    </>
  ),
  bracelets: (
    <>
      <ellipse cx="50" cy="52" rx="24" ry="14" />
      <circle cx="50" cy="66" r="3" />
    </>
  ),
  letters: (
    <>
      <rect x="26" y="34" width="48" height="32" rx="2" />
      <path d="M26 36l24 18 24-18" />
      <circle cx="50" cy="54" r="4" />
    </>
  ),
  bouquets: (
    <>
      <circle cx="42" cy="36" r="7" />
      <circle cx="58" cy="36" r="7" />
      <circle cx="50" cy="28" r="7" />
      <path d="M50 44v30M44 44l6 14 6-14M38 74h24l-6-16H44z" />
    </>
  ),
  combo: (
    <>
      <rect x="28" y="42" width="44" height="30" rx="2" />
      <rect x="24" y="34" width="52" height="10" rx="2" />
      <path d="M50 34v38M50 34c-6-10-16-6-10 0M50 34c6-10 16-6 10 0" />
    </>
  ),
};

export function ProductImage({
  src,
  alt,
  category,
  sizes = "(min-width: 768px) 33vw, 50vw",
  preload = false,
  dimmed = false,
  children,
}: {
  src?: string | null;
  alt: string;
  category: string;
  sizes?: string;
  preload?: boolean;
  dimmed?: boolean; // greyed out, e.g. when sold out
  children?: React.ReactNode; // badges shown on top
}) {
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-blush/60">
      <div className={`absolute inset-0 ${dimmed ? "opacity-55 grayscale" : ""}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className="object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-blush/70 via-cream to-blush-deep/40">
          <svg viewBox="0 0 100 100" className="h-1/2 w-1/2 text-gold" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
            {placeholderArt[category] ?? placeholderArt.combo}
          </svg>
        </div>
      )}
      </div>
      {children}
    </div>
  );
}

/** Small labels in the photo's top-left corner. */
export function StockBadges({ isNew, outOfStock }: { isNew?: boolean; outOfStock?: boolean }) {
  if (!isNew && !outOfStock) return null;
  return (
    <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
      {outOfStock && <span className="rounded-full bg-ink/85 px-2.5 py-1 text-[0.65rem] uppercase tracking-[0.14em] text-cream">Out of stock</span>}
      {isNew && !outOfStock && <span className="rounded-full bg-cream/95 px-2.5 py-1 text-[0.65rem] uppercase tracking-[0.14em] text-rose">New</span>}
    </div>
  );
}
