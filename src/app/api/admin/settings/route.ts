import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }
  const rows = await prisma.siteSetting.findMany();
  return NextResponse.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
}

export async function PUT(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = (await request.json().catch(() => null)) as { key?: string; value?: unknown } | null;
  if (!body?.key || body.value === undefined) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "key and value are required." } }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.siteSetting.upsert({
      where: { key: body.key },
      update: { value: body.value as object },
      create: { key: body.key, value: body.value as object },
    }),
    prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "SETTING_UPDATED",
        entityType: "SiteSetting",
        entityId: body.key,
        metadata: { key: body.key },
      },
    }),
  ]);

  revalidateTag("settings", "max");
  return NextResponse.json({ ok: true });
}
