import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminCareersPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const items = await prisma.careerApplication.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Career Applications</h1>
      <div className="space-y-4">
        {items.map((app) => (
          <Card key={app.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-[var(--text-primary)]">{app.fullName} — {app.position}</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{app.email} · {app.phone}</p>
            </div>
            <Badge variant="cyan">{app.status}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
