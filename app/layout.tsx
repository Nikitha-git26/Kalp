import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { site } from "@/lib/config";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: `${site.fullName} – Minimalist jewellery & gifts`, template: `%s · ${site.fullName}` },
  description: site.description,
  openGraph: {
    siteName: site.fullName,
    images: ["/logo.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f6f3ee",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${cormorant.variable} ${jost.variable} h-full antialiased`}
      // globals.css sets smooth scrolling; this tells Next.js to skip it during page changes.
      data-scroll-behavior="smooth"
    >
      <body className="flex min-h-full flex-col font-sans font-light">{children}</body>
    </html>
  );
}
