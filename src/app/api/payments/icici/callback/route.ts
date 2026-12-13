import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isIciciConfigured, verifyIciciTransactionStatus } from "@/lib/icici";
import { generateTicketPdfBuffer } from "@/lib/pdf";
import { sendEmail } from "@/lib/email";

async function handleCallback(params: URLSearchParams) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const bookingCode = params.get("ReferenceNo") || params.get("bookingCode") || "";
  const responseCode = params.get("Response Code") || params.get("status") || "";
  const txnRef = params.get("Unique Ref Number") || params.get("txnRef") || null;
  const amount = Number(params.get("Transaction Amount") || params.get("amount") || 0);

  if (!bookingCode) {
    return NextResponse.redirect(new URL("/book-ticket?error=missing_reference", siteUrl), 303);
  }

  const booking = await prisma.booking.findUnique({
    where: { bookingCode },
    include: { items: { include: { tier: true } } },
  });

  if (!booking) {
    return NextResponse.redirect(new URL("/book-ticket?error=booking_not_found", siteUrl), 303);
  }

  const confirmationUrl = new URL(`/booking/confirmation/${booking.accessToken}`, siteUrl);

  if (booking.paymentStatus === "PAID") {
    return NextResponse.redirect(confirmationUrl, 303);
  }

  let isSuccess = responseCode === "E000" || responseCode === "PAID";

  if (isIciciConfigured() && isSuccess) {
    const s2s = await verifyIciciTransactionStatus(booking.bookingCode);
    if (s2s.verified && s2s.status !== "PAID") {
      isSuccess = false;
    }
  }

  if (isSuccess && amount === booking.totalAmountInr) {
    await prisma.booking.update({
      where: { id: booking.id },
      data: {
        paymentStatus: "PAID",
        paidAt: new Date(),
        iciciTxnRef: txnRef,
      },
    });

    if (booking.visitorEmail) {
      const pdfBuffer = await generateTicketPdfBuffer({
        bookingCode: booking.bookingCode,
        qrToken: booking.qrToken,
        visitorName: booking.visitorName,
        visitorEmail: booking.visitorEmail,
        visitorPhone: booking.visitorPhone,
        visitDate: booking.visitDate.toISOString().slice(0, 10),
        timeSlot: booking.timeSlot,
        paymentMethod: booking.paymentMethod,
        iciciTxnRef: txnRef,
        totalAmountInr: booking.totalAmountInr,
        items: booking.items.map((item) => ({
          label: item.tier.label,
          quantity: item.quantity,
          unitPriceInr: item.unitPriceInr,
          lineTotalInr: item.lineTotalInr,
        })),
      });

      await sendEmail({
        to: booking.visitorEmail,
        subject: `Ticket Confirmed (${booking.bookingCode}) – Indian Naval Maritime Museum`,
        html: `<p>Dear ${booking.visitorName},</p><p>Your payment of <strong>INR ${booking.totalAmountInr}</strong> is confirmed for <strong>${booking.visitDate.toISOString().slice(0, 10)}</strong> (${booking.timeSlot}).</p><p><a href="${confirmationUrl.toString()}">Open Your QR Entry Pass</a></p>`,
        attachments: [{ filename: `INMM-Receipt-${booking.bookingCode}.pdf`, content: pdfBuffer }],
      });
    }
  } else {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { paymentStatus: "FAILED" },
    });
  }

  return NextResponse.redirect(confirmationUrl, 303);
}

export async function GET(request: NextRequest) {
  return handleCallback(request.nextUrl.searchParams);
}

export async function POST(request: NextRequest) {
  const text = await request.text();
  return handleCallback(new URLSearchParams(text));
}
