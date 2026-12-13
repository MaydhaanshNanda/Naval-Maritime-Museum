import { prisma } from "@/lib/db";
import { getTodayIstDateString } from "@/lib/ist";
import { Card } from "@/components/ui/card";
import { BookingFormClient } from "@/components/sections/booking/BookingFormClient";

export const dynamic = "force-dynamic";

export default async function BookTicketPage() {
  const [tiers, guidelinesRow] = await Promise.all([
    prisma.ticketTier.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.siteSetting.findUnique({ where: { key: "guidelines" } }),
  ]);

  const guidelines = (guidelinesRow?.value as string[] | undefined) ?? [];
  const todayIst = getTodayIstDateString();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
        Online Entry Pass
      </p>
      <h1 className="mt-1 font-display text-3xl font-medium text-[var(--text-primary)]">
        Book Museum Tickets
      </h1>

      {guidelines.length > 0 && (
        <Card className="mt-6">
          <h2 className="font-display text-base font-medium text-[var(--text-primary)]">
            Visitor Guidelines
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--text-muted)]">
            {guidelines.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-8">
        <BookingFormClient tiers={tiers} todayIst={todayIst} />
      </div>
    </div>
  );
}
