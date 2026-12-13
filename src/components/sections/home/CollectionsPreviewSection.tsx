import Link from "next/link";
import { Compass, Shield, Shirt, Ship } from "lucide-react";
import { Card } from "@/components/ui/card";

const CATEGORIES = [
  {
    code: "SHIPS_SUBMARINES",
    title: "Ships & Submarines",
    description: "Coastal bunkers, fleet history, and naval aviation heritage.",
    icon: Ship,
  },
  {
    code: "WEAPONS",
    title: "Weapons & Artillery",
    description: "Naval guns, torpedoes, and historic coastal defence armaments.",
    icon: Shield,
  },
  {
    code: "UNIFORMS",
    title: "Uniforms & Insignia",
    description: "Ceremonial dress, rank badges, and naval traditions.",
    icon: Shirt,
  },
  {
    code: "MODELS",
    title: "Scale Models",
    description: "Precision models including INS Vikrant (R11) and fleet vessels.",
    icon: Compass,
  },
];

export function CollectionsPreviewSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
              64 Curated Exhibits
            </p>
            <h2 className="mt-1 font-display text-2xl font-medium text-[var(--text-primary)] sm:text-3xl">
              Explore the Collections
            </h2>
          </div>
          <Link
            href="/collections"
            className="text-sm font-medium text-[var(--accent-cyan)] hover:underline"
          >
            View all artifacts
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link key={cat.code} href={`/collections?category=${cat.code}`} className="group">
                <Card className="h-full transition-colors group-hover:border-[var(--accent-cyan)]/60">
                  <Icon className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={1.5} />
                  <h3 className="mt-4 font-display text-lg font-medium text-[var(--text-primary)]">
                    {cat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    {cat.description}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
