import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { recoverBookingSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp, verifyTurnstile } from "@/lib/rate-limit";
import { generateTicketPdfBuffer } from "@/lib/pdf";
import { sendEmail } from "@/lib/email";

const GENERIC_MESSAGE =
  "If a matching paid booking was found, we have resent your ticket and receipt to the registered email address.";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`recover:${ip}`, 5, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many recovery attempts. Please try again later." } },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = recoverBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
  }

  const turnstileOk = await verifyTurnstile(parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: { code: "BOT_CHECK_FAILED", message: "Verification failed." } },
      { status: 400 }
    );
  }

  const contact = parsed.data.contact.trim().toLowerCase();
  const booking = await prisma.booking.findFirst({
    where: {
      bookingCode: parsed.data.bookingCode.toUpperCase(),
      paymentStatus: "PAID",
      OR: [
        { visitorEmail: { equals: contact, mode: "insensitive" } },
        { visitorPhone: contact },
      ],
    },
    include: { items: { include: { tier: true } } },
  });

  if (booking && booking.visitorEmail) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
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

    await sendEmail({
      to: booking.visitorEmail,
      subject: `Your Museum Entry Pass (${booking.bookingCode}) – Indian Naval Maritime Museum`,
      html: `<p>Dear ${booking.visitorName},</p><p>Here is your recovered entry pass for <strong>${booking.visitDate.toISOString().slice(0, 10)}</strong> (${booking.timeSlot}).</p><p><a href="${siteUrl}/booking/confirmation/${booking.accessToken}">View QR Entry Pass Online</a></p>`,
      attachments: [{ filename: `INMM-Receipt-${booking.bookingCode}.pdf`, content: pdfBuffer }],
    });
  }

  return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
}
