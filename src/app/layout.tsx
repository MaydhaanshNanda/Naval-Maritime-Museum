import type { Metadata } from "next";
import { Cinzel, Manrope } from "next/font/google";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-cinzel",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.indiannavalmaritimemuseum.com"),
  title: {
    default: "Indian Naval Maritime Museum | Fort Kochi",
    template: "%s | Indian Naval Maritime Museum",
  },
  description:
    "Explore India's naval heritage at the Indian Naval Maritime Museum, Fort Kochi. Browse 64 historic artifacts, listen to audio guides, and book entry tickets online.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Indian Naval Maritime Museum",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cinzel.variable} ${manrope.variable}`}>
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
