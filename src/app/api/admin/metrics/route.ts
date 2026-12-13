import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getIstDayBoundsUtc, getTodayIstDateString, parseDateOnlyUtc } from "@/lib/ist";

export async function GET(request: NextRequest) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const todayIst = getTodayIstDateString();
  const requestedDate = request.nextUrl.searchParams.get("date");
  const targetDate = user.role === "ADMIN" && requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
    ? requestedDate
    : todayIst;

  const { startUtc, endUtc } = getIstDayBoundsUtc(targetDate);
  const visitDateObj = parseDateOnlyUtc(targetDate);

  const [paidToday, visitBookings, refundedVoided, openInquiries, newCareers] = await Promise.all([
    prisma.booking.findMany({
      where: { paymentStatus: "PAID", paidAt: { gte: startUtc, lte: endUtc } },
      select: { source: true, paymentMethod: true, totalAmountInr: true },
    }),
    prisma.booking.findMany({
      where: { visitDate: visitDateObj, paymentStatus: { in: ["PAID", "PENDING"] } },
      select: {
        source: true,
        paymentStatus: true,
        checkedInAt: true,
        items: { select: { quantity: true, tier: { select: { code: true } } } },
      },
    }),
    prisma.booking.findMany({
      where: {
        paymentStatus: { in: ["REFUNDED", "VOIDED"] },
        refundedOrVoidedAt: { gte: startUtc, lte: endUtc },
      },
      select: { paymentStatus: true, totalAmountInr: true },
    }),
    user.role === "ADMIN" ? prisma.contactInquiry.count({ where: { status: "OPEN" } }) : Promise.resolve(0),
    user.role === "ADMIN" ? prisma.careerApplication.count({ where: { status: "NEW" } }) : Promise.resolve(0),
  ]);

  let onlineInr = 0;
  let walkInCashInr = 0;
  let walkInUpiInr = 0;
  for (const b of paidToday) {
    if (b.source === "ONLINE") onlineInr += b.totalAmountInr;
    else if (b.paymentMethod === "CASH") walkInCashInr += b.totalAmountInr;
    else walkInUpiInr += b.totalAmountInr;
  }

  let adult = 0;
  let child = 0;
  let foreign = 0;
  let checkedInToday = 0;
  let totalOnlinePaidToday = 0;
  let pendingOnlineToday = 0;

  for (const b of visitBookings) {
    if (b.paymentStatus === "PENDING") {
      if (b.source === "ONLINE") pendingOnlineToday += 1;
      continue;
    }
    if (b.source === "ONLINE") {
      totalOnlinePaidToday += 1;
      if (b.checkedInAt) checkedInToday += 1;
    }
    for (const item of b.items) {
      if (item.tier.code === "ADULT") adult += item.quantity;
      else if (item.tier.code === "CHILD") child += item.quantity;
      else if (item.tier.code === "FOREIGN") foreign += item.quantity;
    }
  }

  const refundedInr = refundedVoided
    .filter((r) => r.paymentStatus === "REFUNDED")
    .reduce((s, r) => s + r.totalAmountInr, 0);
  const voidedInr = refundedVoided
    .filter((r) => r.paymentStatus === "VOIDED")
    .reduce((s, r) => s + r.totalAmountInr, 0);

  return NextResponse.json({
    date: targetDate,
    earnedTodayInr:
      user.role === "ADMIN"
        ? {
            online: onlineInr,
            walkInCash: walkInCashInr,
            walkInUpi: walkInUpiInr,
            total: onlineInr + walkInCashInr + walkInUpiInr,
            refunded: refundedInr,
            voided: voidedInr,
          }
        : null,
    ticketsToday: { adult, child, foreign, total: adult + child + foreign },
    checkedInToday,
    totalOnlinePaidToday,
    pendingOnlineToday,
    openInquiries,
    newCareers,
  });
}
