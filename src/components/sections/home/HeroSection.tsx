import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroVideoPlaylist } from "./HeroVideoPlaylist";

export interface HeroSectionProps {
  kicker?: string;
  title: string;
  subtitle: string;
  videoSources?: string[];
}

const DEFAULT_HERO_VIDEOS = [
  "/videos/hero.mp4",
  "/videos/hero-2.mp4",
  "/videos/hero-3.mp4",
];

export function HeroSection({
  kicker = "Fort Kochi Heritage Destination",
  title,
  subtitle,
  videoSources = DEFAULT_HERO_VIDEOS,
}: HeroSectionProps) {
  return (
    <section className="relative flex min-h-screen items-center overflow-hidden border-b border-[var(--border-subtle)]/40 bg-[var(--bg-primary)] pt-24 pb-20">
      {videoSources.length > 0 && (
        <>
          <HeroVideoPlaylist sources={videoSources} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B132B]/55 via-[#0B132B]/25 to-[#0B132B]/15"
          />
        </>
      )}

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--accent-cream)]">
            {kicker}
          </p>
          <h1 className="font-display text-3xl font-medium leading-tight tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            {subtitle}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/book-ticket"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 text-sm font-medium text-[#0B132B] transition-colors hover:bg-[#b45309] hover:text-[var(--text-primary)]"
            >
              Book Tickets
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Link>
            <Link
              href="/collections"
              className="inline-flex h-11 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-6 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
            >
              Explore Collections
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
