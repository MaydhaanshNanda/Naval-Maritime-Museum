import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { verifyIciciTransactionStatus } from "@/lib/icici";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const { id } = await context.params;
  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Booking not found." } }, { status: 404 });
  }

  const verify = await verifyIciciTransactionStatus(booking.bookingCode);
  if (verify.verified && verify.status === "PAID" && verify.amountInr === booking.totalAmountInr) {
    await prisma.$transaction([
      prisma.booking.update({
        where: { id: booking.id },
        data: { paymentStatus: "PAID", paidAt: booking.paidAt ?? new Date(), iciciTxnRef: verify.txnRef ?? booking.iciciTxnRef },
      }),
      prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "BOOKING_RECONCILED_PAID",
          entityType: "Booking",
          entityId: booking.id,
          metadata: { bookingCode: booking.bookingCode, txnRef: verify.txnRef },
        },
      }),
    ]);
    return NextResponse.json({ ok: true, paymentStatus: "PAID" });
  }

  return NextResponse.json({ ok: true, paymentStatus: booking.paymentStatus, verified: verify.verified });
}
