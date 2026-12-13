import { prisma } from "@/lib/db";
import { HeroSection } from "@/components/sections/home/HeroSection";
import { BookBannerSection } from "@/components/sections/home/BookBannerSection";
import { CollectionsPreviewSection } from "@/components/sections/home/CollectionsPreviewSection";
import { ReviewsSection } from "@/components/sections/home/ReviewsSection";
import { TimingsLocationSection } from "@/components/sections/home/TimingsLocationSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settingsRows = await prisma.siteSetting.findMany();
  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value])) as Record<
    string,
    Record<string, string>
  >;

  const timings = settings.timings ?? {
    weekdays: "9:30 AM – 5:30 PM",
    weekends: "9:30 AM – 8:00 PM",
    statusNote: "Open Daily",
  };
  const contact = settings.contact ?? {
    address: "K.J. Herschel Road, Veli, Fort Kochi, Kerala 682001",
    googleMapsEmbedUrl: "https://www.google.com/maps?q=Indian+Naval+Maritime+Museum+Kochi&output=embed",
  };
  const socials = settings.socials ?? {};

  return (
    <>
      <HeroSection
        title="Indian Naval Maritime Museum"
        subtitle="Discover centuries of India's seafaring heritage, coastal defence bunkers, historic naval armaments, and scale models at Fort Kochi."
        badges={["Naval Heritage", "Fort Kochi", "64 Historic Exhibits"]}
      />
      <BookBannerSection />
      <CollectionsPreviewSection />
      <ReviewsSection googleReviewsUrl={socials.googleReviewsUrl} />
      <TimingsLocationSection
        weekdays={timings.weekdays}
        weekends={timings.weekends}
        statusNote={timings.statusNote}
        address={contact.address}
        googleMapsEmbedUrl={contact.googleMapsEmbedUrl}
      />
    </>
  );
}
