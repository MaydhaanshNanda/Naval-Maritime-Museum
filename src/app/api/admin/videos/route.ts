import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { videoUpsertSchema } from "@/lib/validators";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const items = await prisma.video.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });

  const body = await request.json().catch(() => null);
  const parsed = videoUpsertSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid video." } }, { status: 400 });

  const item = await prisma.video.create({ data: parsed.data });
  revalidateTag("videos", "max");
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: { code: "MISSING_ID", message: "id required." } }, { status: 400 });
  await prisma.video.delete({ where: { id } });
  revalidateTag("videos", "max");
  return NextResponse.json({ ok: true });
}
