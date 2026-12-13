import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const BOT_UA_REGEX = /bot|crawl|spider|slurp|lighthouse|headless/i;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const ua = request.headers.get("user-agent") || "";
  if (BOT_UA_REGEX.test(ua)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`track:${ip}`, 30, 60);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true, throttled: true });
  }

  const { slug } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { event?: string };
  if (body.event !== "view" && body.event !== "audio_play") {
    return NextResponse.json({ error: { code: "INVALID_EVENT", message: "Invalid event." } }, { status: 400 });
  }

  await prisma.artifact.updateMany({
    where: { slug, isPublished: true },
    data: body.event === "view" ? { viewCount: { increment: 1 } } : { audioPlayCount: { increment: 1 } },
  });

  return NextResponse.json({ ok: true });
}
