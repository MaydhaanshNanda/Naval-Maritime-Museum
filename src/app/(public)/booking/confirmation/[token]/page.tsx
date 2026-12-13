import Link from "next/link";
import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BookingConfirmationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({
    where: { accessToken: token },
    include: { items: { include: { tier: true } } },
  });

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card>
          <h1 className="font-display text-2xl font-medium text-[var(--text-primary)]">
            Booking Not Found
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            This confirmation link is invalid or expired.
          </p>
          <Link href="/booking/recover" className="mt-6 inline-block text-sm text-[var(--accent-cyan)] underline">
            Find or Resend Ticket
          </Link>
        </Card>
      </div>
    );
  }

  const qrDataUrl =
    booking.paymentStatus === "PAID"
      ? await QRCode.toDataURL(booking.qrToken, { width: 220, margin: 1 })
      : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <Card className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--accent-cream)]">
              Booking Reference
            </p>
            <h1 className="mt-1 font-display text-2xl font-medium text-[var(--text-primary)]">
              {booking.bookingCode}
            </h1>
          </div>
          <Badge variant={booking.paymentStatus === "PAID" ? "cyan" : "gold"}>
            {booking.paymentStatus}
          </Badge>
        </div>

        {booking.paymentStatus === "PAID" && qrDataUrl ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-6 sm:flex-row">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt="Museum Entry QR Pass" className="h-44 w-44 rounded-lg bg-white p-2" />
            <div className="space-y-2 text-sm text-[var(--text-muted)]">
              <p><strong className="text-[var(--text-primary)]">Visitor:</strong> {booking.visitorName}</p>
              <p><strong className="text-[var(--text-primary)]">Visit Date:</strong> {booking.visitDate.toISOString().slice(0, 10)}</p>
              <p><strong className="text-[var(--text-primary)]">Time Slot:</strong> {booking.timeSlot}</p>
              <p><strong className="text-[var(--text-primary)]">Amount Paid:</strong> ₹{booking.totalAmountInr}</p>
              <a
                href={`/api/bookings/${booking.accessToken}/receipt.pdf`}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-4 py-2 text-xs font-medium text-[#0B132B]"
              >
                <Download className="h-4 w-4" strokeWidth={1.5} />
                Download PDF Receipt
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 text-sm text-[var(--text-muted)]">
            {booking.paymentStatus === "PENDING"
              ? "Your payment is still pending confirmation from ICICI EasyPay. Please refresh in a few seconds."
              : "Payment was not completed. Please try booking again."}
            <div className="mt-4">
              <Link href="/book-ticket" className="text-sm text-[var(--accent-cyan)] underline">
                Return to Book Tickets
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
