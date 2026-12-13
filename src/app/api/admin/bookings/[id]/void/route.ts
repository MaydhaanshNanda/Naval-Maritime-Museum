import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { reason?: string };
  const reason = body.reason?.trim();
  if (!reason || reason.length < 3) {
    return NextResponse.json({ error: { code: "MISSING_REASON", message: "Void reason is required." } }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking || booking.source !== "WALK_IN" || booking.paymentStatus !== "PAID") {
    return NextResponse.json({ error: { code: "INVALID_STATE", message: "Only PAID walk-in entries can be voided." } }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.booking.update({
      where: { id },
      data: {
        paymentStatus: "VOIDED",
        refundOrVoidReason: reason,
        refundedOrVoidedAt: new Date(),
        refundedOrVoidedBy: user.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "WALKIN_VOIDED",
        entityType: "Booking",
        entityId: id,
        metadata: { bookingCode: booking.bookingCode, reason },
      },
    }),
  ]);

  return NextResponse.json({ ok: true, paymentStatus: "VOIDED" });
}
