import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { walkInSchema } from "@/lib/validators";
import { getTodayIstDateString, parseDateOnlyUtc } from "@/lib/ist";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateWalkInCode(dateStr: string): string {
  const bytes = crypto.randomBytes(6);
  let rand = "";
  for (let i = 0; i < 6; i++) rand += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return `INMM-${dateStr.replace(/-/g, "")}-${rand}`;
}

export async function POST(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN", "GATE_STAFF"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = walkInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid walk-in payload." } },
      { status: 400 }
    );
  }

  const tiers = await prisma.ticketTier.findMany({ where: { isActive: true } });
  const tierMap = new Map(tiers.map((t) => [t.id, t]));

  let totalAmountInr = 0;
  const computedItems: Array<{ tierId: string; quantity: number; unitPriceInr: number; lineTotalInr: number }> = [];

  for (const item of parsed.data.items) {
    const tier = tierMap.get(item.tierId);
    if (!tier) {
      return NextResponse.json({ error: { code: "INVALID_TIER", message: "Invalid ticket tier." } }, { status: 400 });
    }
    const lineTotalInr = tier.priceInr * item.quantity;
    totalAmountInr += lineTotalInr;
    computedItems.push({
      tierId: tier.id,
      quantity: item.quantity,
      unitPriceInr: tier.priceInr,
      lineTotalInr,
    });
  }

  const todayIst = getTodayIstDateString();
  const now = new Date();
  const bookingCode = generateWalkInCode(todayIst);

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        bookingCode,
        accessToken: crypto.randomBytes(32).toString("hex"),
        qrToken: crypto.randomBytes(32).toString("hex"),
        source: "WALK_IN",
        paymentMethod: parsed.data.paymentMethod,
        visitorName: parsed.data.visitorName?.trim() || "Walk-In Visitor",
        visitDate: parseDateOnlyUtc(todayIst),
        timeSlot: "WALK_IN",
        totalAmountInr,
        paymentStatus: "PAID",
        paidAt: now,
        checkedInAt: now,
        checkedInBy: user.id,
        items: { create: computedItems },
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "WALK_IN_SALE",
        entityType: "Booking",
        entityId: created.id,
        metadata: { bookingCode, paymentMethod: parsed.data.paymentMethod, totalAmountInr },
      },
    });

    return created;
  });

  return NextResponse.json({ ok: true, bookingCode: booking.bookingCode, totalAmountInr }, { status: 201 });
}
