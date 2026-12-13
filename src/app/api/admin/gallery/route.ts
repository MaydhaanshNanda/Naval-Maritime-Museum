import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const items = await prisma.galleryItem.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const body = (await request.json().catch(() => null)) as { title?: string; altText?: string; imageUrl?: string; category?: string } | null;
  if (!body?.title || !body?.altText || !body?.imageUrl) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "title, altText, and imageUrl are required." } }, { status: 400 });
  }
  const item = await prisma.galleryItem.create({
    data: { title: body.title, altText: body.altText, imageUrl: body.imageUrl, category: body.category ?? null },
  });
  revalidateTag("gallery", "max");
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: { code: "MISSING_ID", message: "id required." } }, { status: 400 });
  await prisma.galleryItem.delete({ where: { id } });
  revalidateTag("gallery", "max");
  return NextResponse.json({ ok: true });
}
