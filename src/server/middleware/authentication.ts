import "server-only";

import type { NextRequest } from "next/server";
import type { UserRole } from "@/generated/prisma/enums";
import { verifySessionToken } from "@/server/auth/session-token";
import { getEnv } from "@/server/config/env";
import { prisma } from "@/server/db/prisma";
import { UnauthorizedError } from "@/server/errors/app-error";

/** A signed-in teacher or admin. Students do not have accounts. */
export type AuthUser = {
  id: string;
  role: Exclude<UserRole, "STUDENT">;
};

/**
 * Returns the user a session token belongs to, or null.
 *
 * The user is loaded from the database each time, so deleted accounts and
 * changed roles are respected even while an old token is still valid.
 */
export async function findSessionUser(
  token: string | undefined,
): Promise<AuthUser | null> {
  const userId = token ? await verifySessionToken(token) : null;

  if (!userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  return user && user.role !== "STUDENT"
    ? { id: user.id, role: user.role }
    : null;
}

/** For API routes: returns the signed-in user or throws a 401 error. */
export async function requireUser(request: NextRequest): Promise<AuthUser> {
  const token = request.cookies.get(getEnv().COOKIE_NAME)?.value;
  const user = await findSessionUser(token);

  if (!user) {
    throw new UnauthorizedError();
  }

  return user;
}
