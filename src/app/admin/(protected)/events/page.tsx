import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const events = await prisma.event.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Events &amp; Announcements</h1>
      <div className="space-y-4">
        {events.map((e) => (
          <Card key={e.id} className="flex items-center justify-between">
            <div>
              <h2 className="font-medium text-[var(--text-primary)]">{e.title}</h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {e.type} · {e.eventDate ? e.eventDate.toISOString().slice(0, 10) : "No date"}
              </p>
            </div>
            <Badge variant={e.status === "PUBLISHED" ? "cyan" : "default"}>{e.status}</Badge>
          </Card>
        ))}
      </div>
    </div>
  );
}
