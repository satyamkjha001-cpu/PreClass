import "server-only";

import { SignJWT, errors, jwtVerify } from "jose";
import { z } from "zod";
import { getEnv } from "@/server/config/env";

const ALGORITHM = "HS256";
const ISSUER = "preclass";

// A valid signature proves we issued the token; still validate its contents.
const payloadSchema = z.object({ sub: z.uuid() });

function getSecretKey() {
  return new TextEncoder().encode(getEnv().JWT_SECRET);
}

/**
 * Creates a signed session token holding only the user ID. The role is left
 * out on purpose: it is read from the database on every request, so a role
 * change takes effect immediately.
 */
export function createSessionToken(userId: string): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(getEnv().JWT_EXPIRES_IN)
    .sign(getSecretKey());
}

/** Returns the user ID, or null when the token is invalid or expired. */
export async function verifySessionToken(
  token: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: [ALGORITHM],
      issuer: ISSUER,
      requiredClaims: ["exp"],
    });

    return payloadSchema.safeParse(payload).data?.sub ?? null;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }

    // Anything else (for example bad configuration) is a real failure.
    throw error;
  }
}
