import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { FileDown } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DownloadsPage() {
  const items = await prisma.download.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">Resources</p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">Official Downloads</h1>

      {items.length === 0 ? (
        <Card className="mt-8 text-sm text-[var(--text-muted)]">
          No brochures or circulars are currently published.
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-medium text-[var(--text-primary)]">{item.title}</h2>
                {item.description && <p className="mt-1 text-sm text-[var(--text-muted)]">{item.description}</p>}
              </div>
              <a
                href={item.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-4 text-xs font-medium text-[#0B132B]"
              >
                <FileDown className="h-4 w-4" strokeWidth={1.5} />
                Download
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
