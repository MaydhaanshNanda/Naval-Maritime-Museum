import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const idParam = request.nextUrl.searchParams.get("id");
  const legacyId = idParam ? Number.parseInt(idParam, 10) : NaN;

  if (!Number.isNaN(legacyId)) {
    const artifact = await prisma.artifact.findFirst({
      where: { legacyId, isPublished: true },
      select: { slug: true },
    });
    if (artifact) {
      return NextResponse.redirect(new URL(`/collections/${artifact.slug}`, request.url), 301);
    }
  }

  return NextResponse.redirect(new URL("/collections", request.url), 301);
}
