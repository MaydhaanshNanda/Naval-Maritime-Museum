import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import Script from "next/script";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const analyticsId = process.env.NEXT_PUBLIC_ANALYTICS_ID;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />

      {analyticsId && (
        <Script
          defer
          data-domain="indiannavalmaritimemuseum.com"
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      )}
    </div>
  );
}
