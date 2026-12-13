import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/db";
import { ArtifactCategory } from "@prisma/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<ArtifactCategory, string> = {
  SHIPS_SUBMARINES: "Ships & Submarines",
  WEAPONS: "Weapons",
  UNIFORMS: "Uniforms",
  MODELS: "Scale Models",
};

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const category = params.category && Object.values(ArtifactCategory).includes(params.category as ArtifactCategory)
    ? (params.category as ArtifactCategory)
    : undefined;
  const page = Math.max(1, Number.parseInt(params.page || "1", 10) || 1);
  const limit = 12;

  const where: Record<string, unknown> = { isPublished: true };
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.artifact.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.artifact.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)]/40 pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
            Archive
          </p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">
            Museum Collections
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{total} artifacts</p>
        </div>

        <form method="GET" action="/collections" className="flex w-full max-w-md gap-2">
          {category && <input type="hidden" name="category" value={category} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search exhibits"
            className="h-10 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-[var(--accent-gold)] px-4 text-sm font-medium text-[#0B132B]"
          >
            Search
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/collections"
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
            !category
              ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
              : "border-[var(--border-subtle)] text-[var(--text-muted)]"
          }`}
        >
          All
        </Link>
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <Link
            key={key}
            href={`/collections?category=${key}`}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              category === key
                ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
                : "border-[var(--border-subtle)] text-[var(--text-muted)]"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <Card className="mt-8 text-center text-sm text-[var(--text-muted)]">
          No artifacts matched your filter.
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Link key={item.id} href={`/collections/${item.slug}`} className="group">
              <Card className="flex h-full flex-col overflow-hidden p-0 transition-colors group-hover:border-[var(--accent-cyan)]/60">
                <div className="relative h-48 w-full bg-[var(--bg-primary)]">
                  <Image
                    src={item.imageUrl}
                    alt={item.title}
                    fill
                    loading="lazy"
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <Badge variant="cream" className="w-fit">
                    {CATEGORY_LABELS[item.category]}
                  </Badge>
                  <h2 className="mt-3 font-display text-lg font-medium text-[var(--text-primary)]">
                    {item.title}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm text-[var(--text-muted)]">{item.summary}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-10 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
            <Link
              key={p}
              href={`/collections?page=${p}${category ? `&category=${category}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                p === page
                  ? "border-[var(--accent-cyan)] bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
                  : "border-[var(--border-subtle)] text-[var(--text-muted)]"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
