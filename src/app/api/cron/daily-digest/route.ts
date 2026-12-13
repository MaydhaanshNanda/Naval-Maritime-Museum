import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { getIstDayBoundsUtc, getTodayIstDateString, parseDateOnlyUtc } from "@/lib/ist";
import { sendEmail } from "@/lib/email";

function verifyCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET || "";
  const auth = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  if (!secret || auth.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(auth), Buffer.from(expected));
}

async function runDailyDigest(request: Request) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid cron secret." } }, { status: 401 });
  }

  const todayIst = getTodayIstDateString();
  const stateRow = await prisma.siteSetting.findUnique({ where: { key: "last_digest_sent_ist_date" } });
  if ((stateRow?.value as { date?: string } | undefined)?.date === todayIst) {
    return NextResponse.json({ ok: true, skipped: true, reason: "Already sent for today (IST)." });
  }

  const { startUtc, endUtc } = getIstDayBoundsUtc(todayIst);
  const tomorrowIst = new Date(parseDateOnlyUtc(todayIst).getTime() + 86400000).toISOString().slice(0, 10);

  const [paidToday, tomorrowBookings] = await Promise.all([
    prisma.booking.findMany({
      where: { paymentStatus: "PAID", paidAt: { gte: startUtc, lte: endUtc } },
      select: { source: true, paymentMethod: true, totalAmountInr: true, items: { select: { quantity: true } } },
    }),
    prisma.booking.findMany({
      where: { visitDate: parseDateOnlyUtc(tomorrowIst), paymentStatus: "PAID" },
      select: { items: { select: { quantity: true } } },
    }),
  ]);

  let totalInr = 0;
  let onlineVisitors = 0;
  let walkInVisitors = 0;
  for (const b of paidToday) {
    totalInr += b.totalAmountInr;
    const qty = b.items.reduce((s, i) => s + i.quantity, 0);
    if (b.source === "ONLINE") onlineVisitors += qty;
    else walkInVisitors += qty;
  }

  const tomorrowHeadcount = tomorrowBookings.reduce(
    (s, b) => s + b.items.reduce((q, i) => q + i.quantity, 0),
    0
  );

  const recipient = process.env.IN_CHARGE_REPORT_EMAIL || "indiannavymuseum@gmail.com";
  await sendEmail({
    to: recipient,
    subject: `Daily Museum Summary (${todayIst}) – Indian Naval Maritime Museum`,
    html: `
      <h2>Daily Operational Brief (${todayIst})</h2>
      <ul>
        <li><strong>Total Visitors Today:</strong> ${onlineVisitors + walkInVisitors} (Online: ${onlineVisitors}, Walk-In: ${walkInVisitors})</li>
        <li><strong>Net Revenue Collected:</strong> INR ${totalInr}</li>
        <li><strong>Tomorrow's Pre-Booked Headcount (${tomorrowIst}):</strong> ${tomorrowHeadcount}</li>
      </ul>
    `,
  });

  await prisma.siteSetting.upsert({
    where: { key: "last_digest_sent_ist_date" },
    update: { value: { date: todayIst } },
    create: { key: "last_digest_sent_ist_date", value: { date: todayIst } },
  });

  return NextResponse.json({ ok: true, sentTo: recipient, date: todayIst });
}

export async function GET(request: Request) {
  return runDailyDigest(request);
}

export async function POST(request: Request) {
  return runDailyDigest(request);
}
