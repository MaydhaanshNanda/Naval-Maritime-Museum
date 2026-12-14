import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.indiannavalmaritimemuseum.com").replace(/\/$/, "");
  const staticRoutes = [
    "",
    "/about",
    "/collections",
    "/gallery",
    "/book-ticket",
    "/booking/recover",
    "/events",
    "/videos",
    "/downloads",
    "/contact",
    "/careers",
    "/privacy-policy",
    "/terms",
    "/refund-policy",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" || route === "/events" ? "daily" : "weekly",
    priority: route === "" ? 1 : route === "/book-ticket" || route === "/collections" ? 0.9 : 0.7,
  }));

  try {
    const artifacts = await prisma.artifact.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
    });
    for (const a of artifacts) {
      entries.push({
        url: `${siteUrl}/collections/${a.slug}`,
        lastModified: a.updatedAt,
        changeFrequency: "monthly",
        priority: 0.8,
      });
    }
  } catch {
    // Fallback to static routes if DB is unreachable
  }

  return entries;
}
