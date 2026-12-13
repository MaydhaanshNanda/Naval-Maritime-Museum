import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { checkinSchema } from "@/lib/validators";
import { formatIstDateTime, getTodayIstDateString } from "@/lib/ist";

export async function POST(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = checkinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid check-in payload." } },
      { status: 400 }
    );
  }

  const booking = await prisma.booking.findFirst({
    where: parsed.data.qr_token
      ? { qrToken: parsed.data.qr_token }
      : { bookingCode: parsed.data.booking_code!.toUpperCase() },
    include: {
      items: { include: { tier: true } },
      checkedInStaff: { select: { name: true } },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  if (booking.paymentStatus !== "PAID") {
    return NextResponse.json(
      { error: { code: "NOT_PAID", message: `Ticket status is ${booking.paymentStatus}. Entry denied.` } },
      { status: 400 }
    );
  }

  const visitDateStr = booking.visitDate.toISOString().slice(0, 10);
  const todayIst = getTodayIstDateString();
  if (visitDateStr !== todayIst) {
    return NextResponse.json(
      { error: { code: "WRONG_DATE", message: `Ticket is valid for ${visitDateStr}, not today (${todayIst}).` } },
      { status: 400 }
    );
  }

  if (booking.checkedInAt) {
    return NextResponse.json(
      {
        error: {
          code: "ALREADY_CHECKED_IN",
          message: `Already checked in at ${formatIstDateTime(booking.checkedInAt)} by ${booking.checkedInStaff?.name || "Staff"}.`,
        },
        checkedInAt: formatIstDateTime(booking.checkedInAt),
        checkedInByName: booking.checkedInStaff?.name || "Staff",
      },
      { status: 409 }
    );
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.booking.update({
      where: { id: booking.id },
      data: { checkedInAt: now, checkedInBy: user.id },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "GATE_CHECKIN",
        entityType: "Booking",
        entityId: booking.id,
        metadata: { bookingCode: booking.bookingCode },
      },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    bookingCode: booking.bookingCode,
    visitorName: booking.visitorName,
    items: booking.items.map((i) => ({ label: i.tier.label, quantity: i.quantity })),
    checkedInAt: formatIstDateTime(now),
  });
}
