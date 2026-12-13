import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { parseDateOnlyUtc } from "@/lib/ist";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export async function GET(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }

  const from = request.nextUrl.searchParams.get("from");
  const to = request.nextUrl.searchParams.get("to");

  if (!from || !to || !/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
    return NextResponse.json(
      { error: { code: "INVALID_RANGE", message: "Valid from and to YYYY-MM-DD dates are required." } },
      { status: 400 }
    );
  }

  const bookings = await prisma.booking.findMany({
    where: {
      visitDate: { gte: parseDateOnlyUtc(from), lte: parseDateOnlyUtc(to) },
    },
    orderBy: [{ visitDate: "asc" }, { createdAt: "asc" }],
    include: { items: { include: { tier: true } } },
  });

  const headers = [
    "Booking Code",
    "Visit Date",
    "Time Slot",
    "Source",
    "Payment Method",
    "Status",
    "Visitor Name",
    "Email",
    "Phone",
    "Tickets",
    "Total INR",
    "ICICI Txn Ref",
    "Paid At",
    "Refund/Void Reason",
  ];

  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const b of bookings) {
    const ticketSummary = b.items.map((i) => `${i.tier.code}:${i.quantity}`).join(" | ");
    lines.push(
      [
        b.bookingCode,
        b.visitDate.toISOString().slice(0, 10),
        b.timeSlot,
        b.source,
        b.paymentMethod,
        b.paymentStatus,
        b.visitorName,
        b.visitorEmail,
        b.visitorPhone,
        ticketSummary,
        b.totalAmountInr,
        b.iciciTxnRef,
        b.paidAt ? b.paidAt.toISOString() : "",
        b.refundOrVoidReason,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inmm-bookings-${from}-to-${to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
