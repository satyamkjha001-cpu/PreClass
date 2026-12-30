import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { getProfile, publicUserSelect } from "@/modules/users/users.service";
import { createSessionToken } from "@/server/auth/session-token";
import { getEnv } from "@/server/config/env";
import { prisma } from "@/server/db/prisma";
import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from "@/server/errors/app-error";
import { hashPassword, verifyPassword } from "@/server/security/password";
import {
  clearAttempts,
  countAttempt,
  rateLimitKey,
} from "@/server/security/rate-limit";
import type { LoginInput, RegisterInput } from "./schemas/auth.schema";

// Wrong passwords allowed for one email address.
const LOGIN_LIMIT = { attempts: 10, minutes: 15 };

/** Compares in constant time; hashing first makes the lengths equal. */
function isTeacherInviteCode(code: string): boolean {
  const expected = getEnv().TEACHER_INVITE_CODE;

  if (!expected) {
    return false;
  }

  const digest = (value: string) => createHash("sha256").update(value).digest();

  return timingSafeEqual(digest(code), digest(expected));
}

/**
 * Creates a teacher account and signs the teacher in. Students have no
 * accounts: they enter a classroom with its code.
 */
export async function register(input: RegisterInput) {
  const { teacherInviteCode, password, name, email } = input;

  if (!isTeacherInviteCode(teacherInviteCode)) {
    throw new ForbiddenError("The teacher invite code is not valid");
  }

  if (await prisma.user.exists({ email })) {
    throw new ConflictError("An account with this email already exists");
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role: "TEACHER",
    },
    select: publicUserSelect,
  });

  return { user, token: await createSessionToken(user.id) };
}

export async function login({ email, password }: LoginInput) {
  // Counted for unknown emails too, so the limit does not reveal accounts.
  const limitKey = rateLimitKey("login", email);
  await countAttempt(limitKey, LOGIN_LIMIT);

  const account = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true, passwordHash: true },
  });

  const isValid = await verifyPassword(account?.passwordHash ?? null, password);

  // One message for every case, so it does not reveal which emails exist.
  if (!account || !isValid || account.role === "STUDENT") {
    throw new UnauthorizedError("Incorrect email or password");
  }

  await clearAttempts(limitKey);

  return {
    user: await getProfile(account),
    token: await createSessionToken(account.id),
  };
}
