import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

export interface HeroSectionProps {
  kicker?: string;
  title: string;
  subtitle: string;
  badges: string[];
}

export function HeroSection({
  kicker = "Fort Kochi Heritage Destination",
  title,
  subtitle,
  badges,
}: HeroSectionProps) {
  return (
    <section className="border-b border-[var(--border-subtle)]/40 bg-[var(--bg-primary)] py-16 sm:py-24">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
        <div className="space-y-6 lg:col-span-7">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--accent-cream)]">
            {kicker}
          </p>
          <h1 className="font-display text-3xl font-medium leading-tight tracking-tight text-[var(--text-primary)] sm:text-5xl">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
            {subtitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {badges.map((b) => (
              <Badge key={b} variant="cream">
                {b}
              </Badge>
            ))}
          </div>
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
              className="inline-flex h-11 items-center rounded-lg border border-[var(--border-subtle)] px-6 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
            >
              Explore Collections
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)]/60 bg-[var(--bg-surface)] p-8">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cyan)]">
              INS Dronacharya · Fort Kochi
            </p>
            <h2 className="mt-2 font-display text-xl font-medium text-[var(--text-primary)]">
              Preserving India&apos;s Naval Legacy
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              Housed inside historic World War II coastal defence bunkers, the museum chronicles centuries of Indian maritime history—from Chola sea voyages to modern aircraft carriers.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
