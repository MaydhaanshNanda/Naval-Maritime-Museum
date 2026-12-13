import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { ALLOWED_PUBLIC_CONTENT_TYPES, createPublicMediaPresignedPut } from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["artifacts", "audio", "gallery", "events", "downloads"]);

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  }

  const body = (await request.json().catch(() => ({}))) as {
    folder?: string;
    contentType?: string;
    extension?: string;
  };

  if (!body.folder || !ALLOWED_FOLDERS.has(body.folder)) {
    return NextResponse.json({ error: { code: "INVALID_FOLDER", message: "Invalid upload folder." } }, { status: 400 });
  }

  if (!body.contentType || !ALLOWED_PUBLIC_CONTENT_TYPES.has(body.contentType)) {
    return NextResponse.json(
      { error: { code: "UNSUPPORTED_TYPE", message: "Content-Type not allowed." } },
      { status: 400 }
    );
  }

  const result = await createPublicMediaPresignedPut({
    folder: body.folder as "artifacts" | "audio" | "gallery" | "events" | "downloads",
    contentType: body.contentType,
    extension: body.extension || "bin",
  });

  return NextResponse.json(result);
}
