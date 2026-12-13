import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { parseDateOnlyUtc } from "@/lib/ist";
import { BookingSource, PaymentStatus } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }

  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const status = searchParams.get("status");
  const source = searchParams.get("source");
  const q = searchParams.get("q")?.trim();

  const where: Record<string, unknown> = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from) && to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    where.visitDate = { gte: parseDateOnlyUtc(from), lte: parseDateOnlyUtc(to) };
  }
  if (status && Object.values(PaymentStatus).includes(status as PaymentStatus)) {
    where.paymentStatus = status as PaymentStatus;
  }
  if (source && Object.values(BookingSource).includes(source as BookingSource)) {
    where.source = source as BookingSource;
  }
  if (q) {
    where.OR = [
      { bookingCode: { contains: q, mode: "insensitive" } },
      { visitorName: { contains: q, mode: "insensitive" } },
      { visitorEmail: { contains: q, mode: "insensitive" } },
    ];
  }

  const items = await prisma.booking.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: { include: { tier: true } } },
  });

  return NextResponse.json({ items });
}
