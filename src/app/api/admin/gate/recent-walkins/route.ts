import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatIstDateTime, getIstDayBoundsUtc, getTodayIstDateString } from "@/lib/ist";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }

  const { startUtc, endUtc } = getIstDayBoundsUtc(getTodayIstDateString());
  const rows = await prisma.booking.findMany({
    where: {
      source: "WALK_IN",
      createdAt: { gte: startUtc, lte: endUtc },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    include: {
      items: { include: { tier: true } },
      checkedInStaff: { select: { name: true } },
    },
  });

  return NextResponse.json({
    items: rows.map((r) => ({
      id: r.id,
      bookingCode: r.bookingCode,
      paymentMethod: r.paymentMethod,
      paymentStatus: r.paymentStatus,
      totalAmountInr: r.totalAmountInr,
      createdAt: formatIstDateTime(r.createdAt),
      staffName: r.checkedInStaff?.name || "Staff",
      summary: r.items.map((i) => `${i.tier.code}×${i.quantity}`).join(", "),
    })),
  });
}
