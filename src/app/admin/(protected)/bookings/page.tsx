import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getTodayIstDateString } from "@/lib/ist";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const { user } = await requireRole(["ADMIN"]);
  if (!user) redirect("/admin/gate");

  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { items: { include: { tier: true } } },
  });

  const today = getTodayIstDateString();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
          Bookings &amp; Accounting Ledger
        </h1>
        <form action="/api/admin/bookings/export" method="GET" className="flex flex-wrap items-center gap-2">
          <input type="date" name="from" defaultValue={today} className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]" required />
          <input type="date" name="to" defaultValue={today} className="h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)]" required />
          <button type="submit" className="h-9 rounded-lg bg-[var(--accent-gold)] px-4 text-xs font-medium text-[#0B132B]">
            Export CSV
          </button>
        </form>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)]/50 text-[var(--text-muted)]">
            <tr>
              <th className="p-3">Code</th>
              <th className="p-3">Date / Slot</th>
              <th className="p-3">Source</th>
              <th className="p-3">Visitor</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]/30">
            {bookings.map((b) => (
              <tr key={b.id}>
                <td className="p-3 font-medium text-[var(--text-primary)]">{b.bookingCode}</td>
                <td className="p-3 text-[var(--text-muted)]">{b.visitDate.toISOString().slice(0, 10)} · {b.timeSlot}</td>
                <td className="p-3 text-[var(--text-muted)]">{b.source} ({b.paymentMethod})</td>
                <td className="p-3 text-[var(--text-muted)]">{b.visitorName}</td>
                <td className="p-3 font-medium text-[var(--accent-cream)]">₹{b.totalAmountInr}</td>
                <td className="p-3"><Badge variant={b.paymentStatus === "PAID" ? "cyan" : "default"}>{b.paymentStatus}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
