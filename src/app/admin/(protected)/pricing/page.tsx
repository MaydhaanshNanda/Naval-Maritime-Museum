import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");

  const tiers = await prisma.ticketTier.findMany({ orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
        Ticket Pricing (Single Source of Truth)
      </h1>
      <div className="grid gap-4 md:grid-cols-3">
        {tiers.map((t) => (
          <Card key={t.id}>
            <p className="text-xs text-[var(--accent-cyan)]">{t.code}</p>
            <h2 className="mt-1 font-display text-lg font-medium text-[var(--text-primary)]">{t.label}</h2>
            <p className="mt-2 font-display text-2xl text-[var(--accent-cream)]">₹{t.priceInr}</p>
            <p className="mt-2 text-xs text-[var(--text-muted)]">{t.description}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
