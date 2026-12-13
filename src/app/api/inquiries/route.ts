import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { inquirySchema } from "@/lib/validators";
import { checkRateLimit, getClientIp, verifyTurnstile } from "@/lib/rate-limit";
import { getTodayIstDateString, getWeekdayFromDateString, parseDateOnlyUtc } from "@/lib/ist";
import { sendEmail } from "@/lib/email";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`inquiries:${ip}`, 5, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many inquiries. Please try again later." } },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid inquiry data." } },
      { status: 400 }
    );
  }

  const turnstileOk = await verifyTurnstile(parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: { code: "BOT_CHECK_FAILED", message: "Verification failed. Please try again." } },
      { status: 400 }
    );
  }

  let preferredDateObj: Date | null = null;
  if (parsed.data.inquiryType === "SCHOOL_GROUP") {
    if (!parsed.data.institutionName || !parsed.data.groupSize || !parsed.data.preferredDate) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_GROUP_FIELDS",
            message: "Institution name, group size, and preferred date are required for school/group visits.",
          },
        },
        { status: 400 }
      );
    }
    const todayIst = getTodayIstDateString();
    if (parsed.data.preferredDate <= todayIst) {
      return NextResponse.json(
        { error: { code: "INVALID_DATE", message: "Preferred group visit date must be in the future." } },
        { status: 400 }
      );
    }

    const rulesRow = await prisma.siteSetting.findUnique({ where: { key: "booking_rules" } });
    const rules = (rulesRow?.value as { closed_weekdays?: number[]; closed_dates?: string[] } | undefined) ?? {};
    const weekday = getWeekdayFromDateString(parsed.data.preferredDate);
    if (rules.closed_weekdays?.includes(weekday) || rules.closed_dates?.includes(parsed.data.preferredDate)) {
      return NextResponse.json(
        { error: { code: "CLOSED_DATE", message: "The museum is closed on the selected preferred date." } },
        { status: 400 }
      );
    }
    preferredDateObj = parseDateOnlyUtc(parsed.data.preferredDate);
  }

  const created = await prisma.contactInquiry.create({
    data: {
      inquiryType: parsed.data.inquiryType,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      institutionName: parsed.data.institutionName ?? null,
      groupSize: parsed.data.groupSize ?? null,
      preferredDate: preferredDateObj,
      message: parsed.data.message,
    },
  });

  await sendEmail({
    to: parsed.data.email,
    subject: "Inquiry Received – Indian Naval Maritime Museum",
    html: `<p>Dear ${parsed.data.name},</p><p>Thank you for contacting the Indian Naval Maritime Museum (Fort Kochi). Our team has received your inquiry (Ref: ${created.id.slice(0, 8).toUpperCase()}) and will respond shortly.</p>`,
  });

  return NextResponse.json({ id: created.id, ok: true }, { status: 201 });
}
