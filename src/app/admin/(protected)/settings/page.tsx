import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");

  const settings = await prisma.siteSetting.findMany({ orderBy: { key: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">Site Settings</h1>
      <div className="space-y-4">
        {settings.map((s) => (
          <Card key={s.key}>
            <h2 className="font-display text-base font-medium text-[var(--accent-cream)]">{s.key}</h2>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-[var(--bg-primary)] p-3 text-xs text-[var(--text-muted)]">
              {JSON.stringify(s.value, null, 2)}
            </pre>
          </Card>
        ))}
      </div>
    </div>
  );
}
