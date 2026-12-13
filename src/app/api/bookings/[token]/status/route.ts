import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyIciciTransactionStatus } from "@/lib/icici";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const booking = await prisma.booking.findUnique({
    where: { accessToken: token },
    select: {
      id: true,
      bookingCode: true,
      paymentStatus: true,
      totalAmountInr: true,
      visitDate: true,
      timeSlot: true,
      iciciTxnRef: true,
    },
  });

  if (!booking) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Booking not found." } },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  if (booking.paymentStatus === "PENDING") {
    const verify = await verifyIciciTransactionStatus(booking.bookingCode);
    if (verify.verified && verify.status === "PAID" && verify.amountInr === booking.totalAmountInr) {
      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          paymentStatus: "PAID",
          paidAt: new Date(),
          iciciTxnRef: verify.txnRef ?? null,
        },
      });
      booking.paymentStatus = "PAID";
    }
  }

  return NextResponse.json(
    {
      bookingCode: booking.bookingCode,
      paymentStatus: booking.paymentStatus,
      totalAmountInr: booking.totalAmountInr,
      visitDate: booking.visitDate.toISOString().slice(0, 10),
      timeSlot: booking.timeSlot,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
