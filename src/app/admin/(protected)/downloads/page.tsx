import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDownloadsPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const items = await prisma.download.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Downloads ({items.length})</h1>
      <div className="space-y-3">
        {items.map((d) => (
          <Card key={d.id}>
            <p className="font-medium text-[var(--text-primary)]">{d.title}</p>
            <p className="mt-1 text-xs text-[var(--accent-cyan)]">{d.fileUrl}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
