import { NextResponse } from "next/server";
import { getCurrentStaffUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentStaffUser();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Not authenticated." } },
      { status: 401 }
    );
  }
  return NextResponse.json({ user });
}
