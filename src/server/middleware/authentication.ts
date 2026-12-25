import "server-only";

import type { NextRequest } from "next/server";
import type { UserRole } from "@/generated/prisma/enums";
import { verifySessionToken } from "@/server/auth/session-token";
import { getEnv } from "@/server/config/env";
import { prisma } from "@/server/db/prisma";
import { UnauthorizedError } from "@/server/errors/app-error";

/** The signed-in user, as passed to every service. */
export type AuthUser = {
  id: string;
  role: UserRole;
};

/**
 * Returns the signed-in user or throws a 401 error.
 *
 * The user is loaded from the database each time, so deleted accounts and
 * changed roles are respected even while an old token is still valid.
 */
export async function requireUser(request: NextRequest): Promise<AuthUser> {
  const token = request.cookies.get(getEnv().COOKIE_NAME)?.value;
  const userId = token ? await verifySessionToken(token) : null;

  if (!userId) {
    throw new UnauthorizedError();
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  if (!user) {
    throw new UnauthorizedError();
  }

  return user;
}
