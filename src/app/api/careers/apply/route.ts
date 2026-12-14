import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp, verifyTurnstile } from "@/lib/rate-limit";
import { deletePrivateResume, uploadPrivateResume, validateResumeMagicBytes } from "@/lib/storage";
import { sendEmail } from "@/lib/email";

const MAX_RESUME_BYTES = 3 * 1024 * 1024; // 3 MB

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`careers:${ip}`, 3, 900);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many applications. Please try again later." } },
      { status: 429 }
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { error: { code: "INVALID_FORM", message: "Invalid form submission." } },
      { status: 400 }
    );
  }

  const fullName = String(formData.get("fullName") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const position = String(formData.get("position") || "").trim();
  const message = String(formData.get("message") || "").trim() || null;
  const turnstileToken = String(formData.get("turnstileToken") || "") || undefined;
  const file = formData.get("resume");

  if (!fullName || !email || !phone || !position || !(file instanceof File)) {
    return NextResponse.json(
      { error: { code: "MISSING_FIELDS", message: "All required fields and resume file must be provided." } },
      { status: 400 }
    );
  }

  const turnstileOk = await verifyTurnstile(turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: { code: "BOT_CHECK_FAILED", message: "Verification failed." } },
      { status: 400 }
    );
  }

  if (file.size === 0 || file.size > MAX_RESUME_BYTES) {
    return NextResponse.json(
      { error: { code: "FILE_TOO_LARGE", message: "Resume must be between 1 byte and 3 MB." } },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const magic = validateResumeMagicBytes(buffer);
  if (!magic.valid || !magic.ext) {
    return NextResponse.json(
      { error: { code: "INVALID_FILE_TYPE", message: "Only valid PDF, DOC, or DOCX files are accepted." } },
      { status: 400 }
    );
  }

  const resumeKey = await uploadPrivateResume(buffer, magic.ext);

  try {
    const application = await prisma.careerApplication.create({
      data: {
        fullName,
        email,
        phone,
        position,
        resumeKey,
        message,
      },
    });

    await sendEmail({
      to: email,
      subject: `Application Received: ${position} – Indian Naval Maritime Museum`,
      html: `<p>Dear ${fullName},</p><p>We have received your application for <strong>${position}</strong> at the Indian Naval Maritime Museum, Fort Kochi. Our administration will review your profile and contact you if shortlisted.</p>`,
    });

    return NextResponse.json({ id: application.id, ok: true }, { status: 201 });
  } catch (err) {
    await deletePrivateResume(resumeKey).catch(() => { });
    console.error("Career application DB error:", err);
    return NextResponse.json(
      { error: { code: "SERVER_ERROR", message: "Could not save application." } },
      { status: 500 }
    );
  }
}
