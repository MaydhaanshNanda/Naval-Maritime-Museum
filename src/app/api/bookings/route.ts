import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { bookingRequestSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp, verifyTurnstile } from "@/lib/rate-limit";
import {
  getTodayIstDateString,
  getWeekdayFromDateString,
  isPastSlotCutoffToday,
  isWeekendDateString,
  parseDateOnlyUtc,
} from "@/lib/ist";
import { buildIciciCheckoutPayload } from "@/lib/icici";

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateBookingCode(visitDateStr: string): string {
  const datePart = visitDateStr.replace(/-/g, "");
  let randPart = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    randPart += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `INMM-${datePart}-${randPart}`;
}

interface SlotConfig {
  code: string;
  start_time: string;
  end_time: string;
  cutoff_minutes: number;
  max_capacity: number;
}

interface BookingRules {
  closed_weekdays?: number[];
  closed_dates?: string[];
  max_advance_booking_days?: number;
  max_tickets_per_order?: number;
  weekday_slots?: SlotConfig[];
  weekend_slots?: SlotConfig[];
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`bookings:${ip}`, 10, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many booking attempts. Please wait a few minutes." } },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid booking request." } },
      { status: 400 }
    );
  }

  const turnstileOk = await verifyTurnstile(parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: { code: "BOT_CHECK_FAILED", message: "Verification failed. Please retry." } },
      { status: 400 }
    );
  }

  const { visitDate, timeSlot, items, expectedTotalInr } = parsed.data;
  const todayIst = getTodayIstDateString();
  if (visitDate < todayIst) {
    return NextResponse.json(
      { error: { code: "PAST_DATE", message: "Cannot book tickets for a past date." } },
      { status: 400 }
    );
  }

  const [rulesRow, tiers] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "booking_rules" } }),
    prisma.ticketTier.findMany({ where: { isActive: true } }),
  ]);

  const rules = (rulesRow?.value as BookingRules | undefined) ?? {};
  const maxAdvance = rules.max_advance_booking_days ?? 60;
  const maxDate = new Date(parseDateOnlyUtc(todayIst).getTime() + maxAdvance * 86400000)
    .toISOString()
    .slice(0, 10);

  if (visitDate > maxDate) {
    return NextResponse.json(
      { error: { code: "DATE_TOO_FAR", message: `Bookings open up to ${maxAdvance} days in advance.` } },
      { status: 400 }
    );
  }

  const weekday = getWeekdayFromDateString(visitDate);
  if (rules.closed_weekdays?.includes(weekday) || rules.closed_dates?.includes(visitDate)) {
    return NextResponse.json(
      { error: { code: "MUSEUM_CLOSED", message: "The museum is closed on the selected date." } },
      { status: 400 }
    );
  }

  const slots = isWeekendDateString(visitDate) ? (rules.weekend_slots ?? []) : (rules.weekday_slots ?? []);
  const selectedSlot = slots.find((s) => s.code === timeSlot);
  if (!selectedSlot) {
    return NextResponse.json(
      { error: { code: "INVALID_SLOT", message: "Invalid time slot for the selected date." } },
      { status: 400 }
    );
  }

  if (visitDate === todayIst && isPastSlotCutoffToday(selectedSlot.end_time, selectedSlot.cutoff_minutes)) {
    return NextResponse.json(
      { error: { code: "SLOT_CUTOFF", message: "Booking cutoff for this time slot has passed." } },
      { status: 400 }
    );
  }

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const maxPerOrder = rules.max_tickets_per_order ?? 20;
  if (totalQty < 1 || totalQty > maxPerOrder) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUANTITY",
          message: `Select between 1 and ${maxPerOrder} tickets. For larger groups, please use the School/Group Visit form.`,
        },
      },
      { status: 400 }
    );
  }

  const tierMap = new Map(tiers.map((t) => [t.id, t]));
  let totalAmountInr = 0;
  const computedItems: Array<{ tierId: string; quantity: number; unitPriceInr: number; lineTotalInr: number }> = [];

  for (const item of items) {
    const tier = tierMap.get(item.tierId);
    if (!tier) {
      return NextResponse.json(
        { error: { code: "INVALID_TIER", message: "One or more selected ticket tiers are unavailable." } },
        { status: 400 }
      );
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

  if (expectedTotalInr !== undefined && expectedTotalInr !== totalAmountInr) {
    return NextResponse.json(
      {
        error: {
          code: "PRICE_CHANGED",
          message: "Ticket prices were updated. Please review the refreshed total before paying.",
        },
      },
      { status: 409 }
    );
  }

  const visitDateObj = parseDateOnlyUtc(visitDate);
  const expiresAt = new Date(Date.now() + 20 * 60 * 1000);
  const accessToken = crypto.randomBytes(32).toString("hex");
  const qrToken = crypto.randomBytes(32).toString("hex");
  const bookingCode = generateBookingCode(visitDate);

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${visitDate}:${timeSlot}`}))`;

      const activeBookings = await tx.booking.findMany({
        where: {
          visitDate: visitDateObj,
          timeSlot,
          source: "ONLINE",
          OR: [
            { paymentStatus: "PAID" },
            { paymentStatus: "PENDING", expiresAt: { gt: new Date() } },
          ],
        },
        select: { items: { select: { quantity: true } } },
      });

      const used = activeBookings.reduce(
        (sum, b) => sum + b.items.reduce((s, i) => s + i.quantity, 0),
        0
      );

      if (used + totalQty > selectedSlot.max_capacity) {
        throw new Error("SLOT_FULL");
      }

      return tx.booking.create({
        data: {
          bookingCode,
          accessToken,
          qrToken,
          source: "ONLINE",
          paymentMethod: "ICICI_EASYPAY",
          visitorName: parsed.data.visitorName,
          visitorEmail: parsed.data.visitorEmail,
          visitorPhone: parsed.data.visitorPhone,
          visitDate: visitDateObj,
          timeSlot,
          totalAmountInr,
          paymentStatus: "PENDING",
          expiresAt,
          items: {
            create: computedItems,
          },
        },
      });
    });

    const checkout = buildIciciCheckoutPayload({
      bookingCode: booking.bookingCode,
      accessToken: booking.accessToken,
      totalAmountInr: booking.totalAmountInr,
      visitorName: booking.visitorName,
      visitorEmail: booking.visitorEmail || "",
      visitorPhone: booking.visitorPhone || "",
    });

    return NextResponse.json(
      {
        accessToken: booking.accessToken,
        bookingCode: booking.bookingCode,
        totalAmountInr: booking.totalAmountInr,
        checkout,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "SLOT_FULL") {
      return NextResponse.json(
        { error: { code: "SLOT_FULL", message: "Selected time slot has insufficient capacity." } },
        { status: 409 }
      );
    }
    console.error("Booking creation error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Unable to create booking." } },
      { status: 500 }
    );
  }
}
