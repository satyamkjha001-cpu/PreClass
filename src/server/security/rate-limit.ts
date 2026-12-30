import "server-only";

import { createHash } from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { AppError } from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";

type Limit = { attempts: number; minutes: number };

export const rateLimitKey = (...parts: string[]) =>
  createHash("sha256").update(JSON.stringify(parts)).digest("hex");

/**
 * Counts one attempt and throws 429 when there were too many. The time window
 * starts at the first attempt. Checking and counting are one statement, so
 * requests sent at the same moment cannot get past the limit.
 */
export async function countAttempt(key: string, limit: Limit) {
  const [{ attempts, secondsLeft }] = await prisma.$queryRaw<
    { attempts: number; secondsLeft: number }[]
  >`
    INSERT INTO "rate_limits" AS "current" ("keyHash", "attempts", "resetsAt")
    VALUES (${key}, 1, now() + make_interval(mins => ${limit.minutes}::int))
    ON CONFLICT ("keyHash") DO UPDATE SET
      "attempts" = CASE
        WHEN "current"."resetsAt" <= now() THEN 1
        ELSE "current"."attempts" + 1
      END,
      "resetsAt" = CASE
        WHEN "current"."resetsAt" <= now() THEN EXCLUDED."resetsAt"
        ELSE "current"."resetsAt"
      END
    RETURNING
      "attempts",
      EXTRACT(EPOCH FROM "resetsAt" - now())::int AS "secondsLeft"
  `;

  if (attempts > limit.attempts) {
    const minutes = Math.max(1, Math.ceil(secondsLeft / 60));

    throw new AppError(
      `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "TOO_MANY_REQUESTS",
    );
  }
}

/** Forgets the attempts of this key, and every window that has ended. */
export async function clearAttempts(key: string) {
  await prisma.rateLimit.deleteMany({
    where: { OR: [{ keyHash: key }, { resetsAt: { lte: new Date() } }] },
  });
}
