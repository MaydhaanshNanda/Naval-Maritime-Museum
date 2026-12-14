import type { NextConfig } from "next";

const iciciGatewayOrigin = (() => {
  try {
    return process.env.ICICI_GATEWAY_URL
      ? new URL(process.env.ICICI_GATEWAY_URL).origin
      : "https://eazypay.icicibank.com";
  } catch {
    return "https://eazypay.icicibank.com";
  }
})();

const cspDirectives = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://plausible.io https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "font-src 'self' https://fonts.gstatic.com",
  `form-action 'self' ${iciciGatewayOrigin}`,
  "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com https://challenges.cloudflare.com",
  "connect-src 'self' https://challenges.cloudflare.com https://plausible.io https://www.google-analytics.com",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "**" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: cspDirectives },
        ],
      },
    ];
  },
  async redirects() {
    const legacyPermanent = (source: string, destination: string) => ({
      source,
      destination,
      permanent: true,
    });
    return [
      legacyPermanent("/index.php", "/"),
      legacyPermanent("/about.php", "/about"),
      legacyPermanent("/collections.php", "/collections"),
      legacyPermanent("/gallery.php", "/gallery"),
      legacyPermanent("/book-ticket.php", "/book-ticket"),
      legacyPermanent("/booking.php", "/book-ticket"),
      legacyPermanent("/pay.php", "/book-ticket"),
      legacyPermanent("/videos.php", "/videos"),
      legacyPermanent("/events.php", "/events"),
      legacyPermanent("/downloads.php", "/downloads"),
      legacyPermanent("/contact.php", "/contact"),
      legacyPermanent("/careers.php", "/careers"),
    ];
  },
};

export default nextConfig;
