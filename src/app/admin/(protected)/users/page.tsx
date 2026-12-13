import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Staff Accounts</h1>
      <div className="space-y-3">
        {users.map((u) => (
          <Card key={u.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium text-[var(--text-primary)]">{u.name}</p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{u.email}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={u.role === "ADMIN" ? "gold" : "cyan"}>{u.role}</Badge>
              <Badge>{u.isActive ? "Active" : "Disabled"}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
