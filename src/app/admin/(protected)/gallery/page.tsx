import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const items = await prisma.galleryItem.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Gallery ({items.length})</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((g) => (
          <Card key={g.id}>
            <p className="font-medium text-[var(--text-primary)]">{g.title}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">Alt: {g.altText}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
