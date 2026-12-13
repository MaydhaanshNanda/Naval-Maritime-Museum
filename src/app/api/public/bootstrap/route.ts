import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PublishStatus, EventType } from "@prisma/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [tiers, settingsRows, announcements] = await Promise.all([
    prisma.ticketTier.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.siteSetting.findMany(),
    prisma.event.findMany({
      where: {
        type: EventType.ANNOUNCEMENT,
        status: PublishStatus.PUBLISHED,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));
  return NextResponse.json({ tiers, settings, announcements });
}
