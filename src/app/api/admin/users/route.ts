import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, requireRole } from "@/lib/auth";
import { staffCreateSchema } from "@/lib/validators";
import { StaffRole } from "@prisma/client";

export async function GET() {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const { errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus) return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus });

  const body = await request.json().catch(() => null);
  const parsed = staffCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_INPUT", message: parsed.error.issues[0]?.message || "Invalid staff input." } }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: { code: "EMAIL_EXISTS", message: "Email already registered." } }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
    },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user: actor, errorStatus, errorMessage } = await requireRole(["ADMIN"]);
  if (errorStatus || !actor) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED", message: errorMessage } }, { status: errorStatus ?? 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    isActive?: boolean;
    role?: StaffRole;
    newPassword?: string;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: { code: "MISSING_ID", message: "User id is required." } }, { status: 400 });
  }

  if (body.id === actor.id && (body.isActive === false || (body.role && body.role !== "ADMIN"))) {
    return NextResponse.json(
      { error: { code: "SELF_LOCKOUT_FORBIDDEN", message: "You cannot deactivate or demote your own admin account." } },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { id: body.id } });
  if (!target) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "User not found." } }, { status: 404 });
  }

  if (target.role === "ADMIN" && (body.isActive === false || (body.role && body.role !== "ADMIN"))) {
    const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
    if (activeAdmins <= 1) {
      return NextResponse.json(
        { error: { code: "LAST_ADMIN", message: "Cannot deactivate or demote the last active ADMIN." } },
        { status: 400 }
      );
    }
  }

  const data: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") data.isActive = body.isActive;
  if (body.role && Object.values(StaffRole).includes(body.role)) data.role = body.role;
  if (body.newPassword && body.newPassword.length >= 10) data.passwordHash = hashPassword(body.newPassword);

  const updated = await prisma.user.update({
    where: { id: body.id },
    data,
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  return NextResponse.json({ user: updated });
}
