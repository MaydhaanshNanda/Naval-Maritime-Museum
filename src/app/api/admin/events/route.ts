import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { eventUpsertSchema } from "@/lib/validators";
import { parseDateOnlyUtc } from "@/lib/ist";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const items = await prisma.event.findMany({ orderBy: [{ createdAt: "desc" }] });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });

  const body = await request.json().catch(() => null);
  const parsed = eventUpsertSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid event." } }, { status: 400 });

  const item = await prisma.event.create({
    data: {
      title: parsed.data.title,
      type: parsed.data.type,
      eventDate: parsed.data.eventDate ? parseDateOnlyUtc(parsed.data.eventDate) : null,
      status: parsed.data.status,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      description: parsed.data.description,
      posterUrl: parsed.data.posterUrl ?? null,
    },
  });
  revalidateTag("events", "max");
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: { code: "MISSING_ID", message: "id required." } }, { status: 400 });
  await prisma.event.delete({ where: { id } });
  revalidateTag("events", "max");
  return NextResponse.json({ ok: true });
}
