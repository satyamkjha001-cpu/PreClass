import "server-only";

import type { AuthUser } from "@/server/middleware/authentication";
import { prisma } from "@/server/db/prisma";
import type { UpdateProfileInput } from "./schemas/users.schema";

/** The only user fields that may leave the server. Excludes passwordHash. */
export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

export function getProfile(user: { id: string }) {
  return prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: publicUserSelect,
  });
}

export function updateProfile(user: AuthUser, input: UpdateProfileInput) {
  return prisma.user.update({
    where: { id: user.id },
    data: input,
    select: publicUserSelect,
  });
}
