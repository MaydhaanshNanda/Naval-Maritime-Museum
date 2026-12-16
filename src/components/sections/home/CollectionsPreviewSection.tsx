"use client";

import Link from "next/link";
import { Compass, Shield, Shirt, Ship } from "lucide-react";
import MagicBento from "@/components/MagicBento";

const CATEGORIES = [
  {
    id: "SHIPS_SUBMARINES",
    label: "Heritage",
    title: "Ships & Submarines",
    description: "Coastal bunkers, fleet history, and naval aviation heritage.",
    href: "/collections?category=SHIPS_SUBMARINES",
    icon: <Ship className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={1.5} />,
    colSpan: 2,
  },
  {
    id: "WEAPONS",
    label: "Armaments",
    title: "Weapons & Artillery",
    description: "Naval guns, torpedoes, and historic coastal defence armaments.",
    href: "/collections?category=WEAPONS",
    icon: <Shield className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={1.5} />,
    colSpan: 2,
  },
  {
    id: "UNIFORMS",
    label: "Tradition",
    title: "Uniforms & Insignia",
    description: "Ceremonial dress, rank badges, and naval traditions.",
    href: "/collections?category=UNIFORMS",
    icon: <Shirt className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={1.5} />,
    colSpan: 2,
  },
  {
    id: "MODELS",
    label: "Fleet",
    title: "Scale Models",
    description: "Precision models including INS Vikrant (R11) and fleet vessels.",
    href: "/collections?category=MODELS",
    icon: <Compass className="h-5 w-5 text-[var(--accent-cyan)]" strokeWidth={1.5} />,
    colSpan: 2,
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

        <div className="mt-8">
          <MagicBento
            items={CATEGORIES}
            cols={4}
            rowHeight={180}
            gap={16}
            radius={12}
            theme="dark"
            glowColor="#5BC0DE"
            enableStars={false}
            enableSpotlight={true}
            enableBorderGlow={true}
            enableTilt={false}
            clickEffect={false}
            style={{
              "--mb-surface": "#1C2541",
              "--mb-edge": "rgba(58, 80, 107, 0.65)",
              "--mb-highlight": "rgba(91, 192, 222, 0.08)",
              "--mb-ink": "#F8FAFC",
              "--mb-muted": "#CBD5E1",
            }}
          />
        </div>
      </div>
    </section>
  );
}
