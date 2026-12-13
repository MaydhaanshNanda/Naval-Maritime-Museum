import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { CareerStatus } from "@prisma/client";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const items = await prisma.careerApplication.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ items });
}

export async function PATCH(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });

  const body = (await request.json().catch(() => null)) as { id?: string; status?: CareerStatus } | null;
  if (!body?.id || !body.status || !Object.values(CareerStatus).includes(body.status)) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "Valid id and status required." } }, { status: 400 });
  }
  const item = await prisma.careerApplication.update({ where: { id: body.id }, data: { status: body.status } });
  return NextResponse.json({ item });
}
