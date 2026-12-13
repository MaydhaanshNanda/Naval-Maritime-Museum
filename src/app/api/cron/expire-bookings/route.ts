import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { verifyIciciTransactionStatus } from "@/lib/icici";

function verifyCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET || "";
  const auth = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  if (!secret || auth.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(auth), Buffer.from(expected));
}

async function runExpireBookings(request: Request) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: "Invalid cron secret." } }, { status: 401 });
  }

  const stale = await prisma.booking.findMany({
    where: {
      source: "ONLINE",
      paymentStatus: "PENDING",
      expiresAt: { lt: new Date() },
    },
    take: 50,
  });

  let expiredCount = 0;
  let recoveredCount = 0;

  for (const b of stale) {
    const verify = await verifyIciciTransactionStatus(b.bookingCode);
    if (verify.verified && verify.status === "PAID" && verify.amountInr === b.totalAmountInr) {
      await prisma.booking.update({
        where: { id: b.id },
        data: { paymentStatus: "PAID", paidAt: new Date(), iciciTxnRef: verify.txnRef ?? null },
      });
      recoveredCount += 1;
    } else {
      await prisma.booking.update({
        where: { id: b.id },
        data: { paymentStatus: "EXPIRED" },
      });
      expiredCount += 1;
    }
  }

  return NextResponse.json({ ok: true, expiredCount, recoveredCount });
}

export async function GET(request: Request) {
  return runExpireBookings(request);
}

export async function POST(request: Request) {
  return runExpireBookings(request);
}
