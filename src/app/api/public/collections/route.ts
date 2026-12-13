import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { ArtifactCategory } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim() || "";
  const categoryParam = searchParams.get("category")?.trim() || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(24, Math.max(1, Number.parseInt(searchParams.get("limit") || "12", 10) || 12));

  const where: Record<string, unknown> = { isPublished: true };
  if (categoryParam && Object.values(ArtifactCategory).includes(categoryParam as ArtifactCategory)) {
    where.category = categoryParam as ArtifactCategory;
  }
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.artifact.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
        summary: true,
        imageUrl: true,
        audioUrl: true,
      },
    }),
    prisma.artifact.count({ where }),
  ]);

  return NextResponse.json({
    items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  });
}
