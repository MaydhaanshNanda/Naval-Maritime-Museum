import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { pricingUpdateSchema } from "@/lib/validators";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }
  const tiers = await prisma.ticketTier.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ tiers });
}

export async function PUT(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = pricingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Invalid pricing data." } }, { status: 400 });
  }

  await prisma.$transaction([
    ...parsed.data.tiers.map((t) =>
      prisma.ticketTier.update({
        where: { id: t.id },
        data: { label: t.label, priceInr: t.priceInr, description: t.description ?? null, isActive: t.isActive },
      })
    ),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "PRICING_UPDATED",
        entityType: "TicketTier",
        entityId: "all",
        metadata: { count: parsed.data.tiers.length },
      },
    }),
  ]);

  revalidateTag("pricing", "max");
  return NextResponse.json({ ok: true });
}
