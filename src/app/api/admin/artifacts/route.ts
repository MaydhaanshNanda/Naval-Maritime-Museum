import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { artifactUpsertSchema } from "@/lib/validators";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }
  const items = await prisma.artifact.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = artifactUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid artifact." } }, { status: 400 });
  }

  const created = await prisma.artifact.create({ data: parsed.data });
  await prisma.auditLog.create({
    data: { actorId: user.id, action: "ARTIFACT_CREATED", entityType: "Artifact", entityId: created.id, metadata: { slug: created.slug } },
  });
  revalidateTag("artifacts", "max");
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PUT(request: Request) {
  const { user, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) {
    return NextResponse.json({ error: { code: "MISSING_ID", message: "Artifact id is required." } }, { status: 400 });
  }
  const parsed = artifactUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid artifact." } }, { status: 400 });
  }

  const updated = await prisma.artifact.update({ where: { id: body.id }, data: parsed.data });
  revalidateTag("artifacts", "max");
  return NextResponse.json({ item: updated });
}

export async function DELETE(request: NextRequest) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: { code: "MISSING_ID", message: "id required." } }, { status: 400 });

  await prisma.artifact.delete({ where: { id } });
  revalidateTag("artifacts", "max");
  return NextResponse.json({ ok: true });
}
