"use client";

import Link from "next/link";
import { useState } from "react";
import { cartCount, useCart } from "@/lib/cart-store";

const links = [
  { href: "/shop", label: "Shop" },
  { href: "/gift-add-ons", label: "Gift add-ons" },
  { href: "/#gift-boxes", label: "Gift boxes" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const count = cartCount(useCart());

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ivory/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <button
          type="button"
          className="-ml-2 p-2 md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
          </svg>
        </button>

        <Link href="/" className="flex flex-col items-center leading-none md:items-start" onClick={() => setOpen(false)}>
          <span className="font-serif text-3xl font-medium tracking-[0.12em]">KALP</span>
          <span className="text-[0.55rem] tracking-[0.5em] text-muted">STUDIOO</span>
        </Link>

        <nav className="hidden gap-8 text-sm tracking-wide md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-rose">
              {l.label}
            </Link>
          ))}
        </nav>

        <Link href="/cart" className="relative -mr-2 p-2" aria-label={`Bag, ${count} items`} onClick={() => setOpen(false)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M5 8h14l-1.2 12H6.2L5 8z" />
            <path d="M9 8V6.5a3 3 0 016 0V8" />
          </svg>
          {count > 0 && (
            <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-[0.65rem] text-white">
              {count}
            </span>
          )}
        </Link>
      </div>

      {open && (
        <nav className="container-page flex flex-col border-t border-line/70 pb-4 md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="border-b border-line/50 py-3.5 text-lg" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
