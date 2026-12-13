import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getIstDayBoundsUtc, getTodayIstDateString, parseDateOnlyUtc } from "@/lib/ist";
import { Card } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { user } = await requireRole(["ADMIN", "GATE_STAFF"]);
  const todayIst = getTodayIstDateString();
  const { startUtc, endUtc } = getIstDayBoundsUtc(todayIst);

  const [paidToday, visitToday] = await Promise.all([
    prisma.booking.findMany({
      where: { paymentStatus: "PAID", paidAt: { gte: startUtc, lte: endUtc } },
      select: { totalAmountInr: true },
    }),
    prisma.booking.findMany({
      where: { visitDate: parseDateOnlyUtc(todayIst), paymentStatus: "PAID" },
      select: { source: true, checkedInAt: true, items: { select: { quantity: true } } },
    }),
  ]);

  const earnedToday = paidToday.reduce((s, b) => s + b.totalAmountInr, 0);
  const ticketsToday = visitToday.reduce((s, b) => s + b.items.reduce((q, i) => q + i.quantity, 0), 0);
  const checkedInCount = visitToday.filter((b) => b.source === "ONLINE" && b.checkedInAt).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
          {todayIst} (IST)
        </p>
        <h1 className="mt-1 font-display text-2xl font-medium text-[var(--text-primary)]">
          Operational Overview
        </h1>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        {user?.role === "ADMIN" && (
          <Card>
            <p className="text-xs text-[var(--text-muted)]">Earned Today</p>
            <p className="mt-2 font-display text-3xl font-medium text-[var(--accent-cream)]">
              ₹{earnedToday}
            </p>
          </Card>
        )}
        <Card>
          <p className="text-xs text-[var(--text-muted)]">Tickets Booked / Admitted Today</p>
          <p className="mt-2 font-display text-3xl font-medium text-[var(--text-primary)]">
            {ticketsToday}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--text-muted)]">Online Passes Checked In</p>
          <p className="mt-2 font-display text-3xl font-medium text-[var(--accent-cyan)]">
            {checkedInCount}
          </p>
        </Card>
      </div>
    </div>
  );
}
