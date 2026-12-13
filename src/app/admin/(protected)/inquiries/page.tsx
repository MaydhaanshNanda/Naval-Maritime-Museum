import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const items = await prisma.contactInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 50 });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Inquiries &amp; School Visits</h1>
      <div className="space-y-4">
        {items.map((inq) => (
          <Card key={inq.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[var(--text-primary)]">{inq.name} ({inq.email})</span>
              <Badge variant={inq.status === "OPEN" ? "gold" : "cyan"}>{inq.inquiryType} · {inq.status}</Badge>
            </div>
            {inq.institutionName && (
              <p className="text-xs text-[var(--accent-cream)]">
                Institution: {inq.institutionName} · Group Size: {inq.groupSize} · Preferred: {inq.preferredDate?.toISOString().slice(0, 10)}
              </p>
            )}
            <p className="text-sm text-[var(--text-muted)]">{inq.message}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
