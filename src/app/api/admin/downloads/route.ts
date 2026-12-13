import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const items = await prisma.download.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const body = (await request.json().catch(() => null)) as { title?: string; description?: string; fileUrl?: string; fileSizeBytes?: number } | null;
  if (!body?.title || !body?.fileUrl) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: "title and fileUrl are required." } }, { status: 400 });
  }
  const item = await prisma.download.create({
    data: { title: body.title, description: body.description ?? null, fileUrl: body.fileUrl, fileSizeBytes: body.fileSizeBytes ?? 0 },
  });
  revalidateTag("downloads", "max");
  return NextResponse.json({ item }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: { code: "MISSING_ID", message: "id required." } }, { status: 400 });
  await prisma.download.delete({ where: { id } });
  revalidateTag("downloads", "max");
  return NextResponse.json({ ok: true });
}
