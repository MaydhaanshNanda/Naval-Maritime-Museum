import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateTicketPdfBuffer } from "@/lib/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const booking = await prisma.booking.findUnique({
    where: { accessToken: token },
    include: {
      items: { include: { tier: true } },
    },
  });

  if (!booking || booking.paymentStatus !== "PAID") {
    return NextResponse.json(
      { error: { code: "RECEIPT_UNAVAILABLE", message: "Paid booking receipt not found." } },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    );
  }

  const pdfBuffer = await generateTicketPdfBuffer({
    bookingCode: booking.bookingCode,
    qrToken: booking.qrToken,
    visitorName: booking.visitorName,
    visitorEmail: booking.visitorEmail,
    visitorPhone: booking.visitorPhone,
    visitDate: booking.visitDate.toISOString().slice(0, 10),
    timeSlot: booking.timeSlot,
    paymentMethod: booking.paymentMethod,
    iciciTxnRef: booking.iciciTxnRef,
    totalAmountInr: booking.totalAmountInr,
    items: booking.items.map((item) => ({
      label: item.tier.label,
      quantity: item.quantity,
      unitPriceInr: item.unitPriceInr,
      lineTotalInr: item.lineTotalInr,
    })),
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="INMM-Receipt-${booking.bookingCode}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
