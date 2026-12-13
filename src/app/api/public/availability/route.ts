import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getTodayIstDateString,
  getWeekdayFromDateString,
  isPastSlotCutoffToday,
  isWeekendDateString,
  parseDateOnlyUtc,
} from "@/lib/ist";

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
  weekday_slots?: SlotConfig[];
  weekend_slots?: SlotConfig[];
}

export async function GET(request: NextRequest) {
  const dateStr = request.nextUrl.searchParams.get("date");
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return NextResponse.json(
      { error: { code: "INVALID_DATE", message: "Valid YYYY-MM-DD date is required." } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const todayIst = getTodayIstDateString();
  if (dateStr < todayIst) {
    return NextResponse.json(
      { isClosed: true, reason: "Cannot book tickets for past dates.", slots: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const rulesRow = await prisma.siteSetting.findUnique({ where: { key: "booking_rules" } });
  const rules = (rulesRow?.value as BookingRules | undefined) ?? {};

  const maxAdvance = rules.max_advance_booking_days ?? 60;
  const maxDate = new Date(parseDateOnlyUtc(todayIst).getTime() + maxAdvance * 86400000)
    .toISOString()
    .slice(0, 10);

  if (dateStr > maxDate) {
    return NextResponse.json(
      { isClosed: true, reason: `Bookings open up to ${maxAdvance} days in advance.`, slots: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const weekday = getWeekdayFromDateString(dateStr);
  if (rules.closed_weekdays?.includes(weekday) || rules.closed_dates?.includes(dateStr)) {
    return NextResponse.json(
      { isClosed: true, reason: "The museum is closed on the selected date.", slots: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const slots = isWeekendDateString(dateStr) ? (rules.weekend_slots ?? []) : (rules.weekday_slots ?? []);
  const visitDate = parseDateOnlyUtc(dateStr);
  const now = new Date();

  const booked = await prisma.booking.findMany({
    where: {
      visitDate,
      source: "ONLINE",
      OR: [
        { paymentStatus: "PAID" },
        { paymentStatus: "PENDING", expiresAt: { gt: now } },
      ],
    },
    select: {
      timeSlot: true,
      items: { select: { quantity: true } },
    },
  });

  const usedBySlot = new Map<string, number>();
  for (const b of booked) {
    const qty = b.items.reduce((sum, i) => sum + i.quantity, 0);
    usedBySlot.set(b.timeSlot, (usedBySlot.get(b.timeSlot) ?? 0) + qty);
  }

  const result = slots.map((slot) => {
    const used = usedBySlot.get(slot.code) ?? 0;
    const remaining = Math.max(0, slot.max_capacity - used);
    const pastCutoff = dateStr === todayIst && isPastSlotCutoffToday(slot.end_time, slot.cutoff_minutes);
    return {
      code: slot.code,
      startTime: slot.start_time,
      endTime: slot.end_time,
      remainingCapacity: remaining,
      isAvailable: !pastCutoff && remaining > 0,
      reason: pastCutoff ? "Slot cutoff passed" : remaining === 0 ? "Sold out" : null,
    };
  });

  return NextResponse.json(
    { isClosed: false, slots: result },
    { headers: { "Cache-Control": "no-store" } }
  );
}
