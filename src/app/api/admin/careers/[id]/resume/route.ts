import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { getPrivateResumePresignedGet } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: errorMessage } },
      { status: errorStatus, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { id } = await context.params;
  const app = await prisma.careerApplication.findUnique({
    where: { id },
    select: { resumeKey: true },
  });

  if (!app) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Application not found." } },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = await getPrivateResumePresignedGet(app.resumeKey);
  return NextResponse.json({ url, expiresInSeconds: 60 }, { headers: { "Cache-Control": "no-store" } });
}
