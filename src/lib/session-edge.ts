import { jwtVerify } from "jose";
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
