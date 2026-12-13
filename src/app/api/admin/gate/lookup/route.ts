import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatIstDateTime, getTodayIstDateString } from "@/lib/ist";

export async function GET(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }

  const query = request.nextUrl.searchParams.get("query")?.trim();
  if (!query) {
    return NextResponse.json({ error: { code: "MISSING_QUERY", message: "Provide qr_token or booking_code." } }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: {
      OR: [{ qrToken: query }, { bookingCode: query.toUpperCase() }],
    },
    include: {
      items: { include: { tier: true } },
      checkedInStaff: { select: { name: true } },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  const visitDateStr = booking.visitDate.toISOString().slice(0, 10);
  const todayIst = getTodayIstDateString();

  return NextResponse.json({
    id: booking.id,
    bookingCode: booking.bookingCode,
    visitorName: booking.visitorName,
    visitDate: visitDateStr,
    isToday: visitDateStr === todayIst,
    timeSlot: booking.timeSlot,
    paymentStatus: booking.paymentStatus,
    totalAmountInr: booking.totalAmountInr,
    checkedInAt: booking.checkedInAt ? formatIstDateTime(booking.checkedInAt) : null,
    checkedInByName: booking.checkedInStaff?.name ?? null,
    items: booking.items.map((i) => ({ label: i.tier.label, quantity: i.quantity })),
  });
}
