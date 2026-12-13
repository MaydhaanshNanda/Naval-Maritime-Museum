import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import { prisma } from "./db";
import type { StaffRole } from "@prisma/client";

export const SESSION_COOKIE_NAME = "inmm_session";

function getJwtSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "dev-session-secret-change-in-production-min-32-chars";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  sub: string;
  role: StaffRole;
  name: string;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, name: payload.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.role || !payload.name) return null;
    return {
      sub: payload.sub,
      role: payload.role as StaffRole,
      name: String(payload.name),
    };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export async function getCurrentStaffUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export async function requireRole(allowedRoles: StaffRole[]) {
  const user = await getCurrentStaffUser();
  if (!user) {
    return { user: null, errorStatus: 401 as const, errorMessage: "Authentication required." };
  }
  if (!allowedRoles.includes(user.role)) {
    return { user: null, errorStatus: 403 as const, errorMessage: "Insufficient permissions." };
  }
  return { user, errorStatus: null, errorMessage: null };
}
