import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logOut } from "../actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

// Admin pages read the login session on every request, so they aren't prerendered.
export const instant = false;

const nav = [
  { href: "/admin", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/combos", label: "Gift boxes" },
  { href: "/admin/pincodes", label: "PIN codes" },
  { href: "/admin/settings", label: "Payments" },
] as const;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-line bg-cream">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-3">
          <Link href="/admin" className="font-serif text-2xl tracking-[0.12em]">
            KALP <span className="text-xs tracking-[0.3em] text-muted">ADMIN</span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-muted hover:text-ink" target="_blank">
              View shop ↗
            </Link>
            <form action={logOut}>
              <button type="submit" className="text-muted underline underline-offset-4 hover:text-ink">
                Log out
              </button>
            </form>
          </div>
        </div>
        <nav className="container-page -mb-px flex gap-1 overflow-x-auto">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm hover:border-gold">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="container-page py-8">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}
