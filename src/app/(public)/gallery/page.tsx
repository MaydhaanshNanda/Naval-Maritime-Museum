import Image from "next/image";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const items = await prisma.galleryItem.findMany({
    where: { isPublished: true },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
        Visual Archive
      </p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">
        Museum Gallery
      </h1>

      {items.length === 0 ? (
        <Card className="mt-8 text-sm text-[var(--text-muted)]">
          Gallery photographs will appear here once published by museum staff.
        </Card>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden p-0">
              <div className="relative h-64 w-full">
                <Image
                  src={item.imageUrl}
                  alt={item.altText}
                  fill
                  loading="lazy"
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <div className="p-4">
                <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
