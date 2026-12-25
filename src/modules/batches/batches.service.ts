import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { generateJoinCode } from "@/server/security/join-code";
import { AppError, NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableBatch,
  type Viewer,
} from "@/server/middleware/authorization";
import type {
  CreateBatchInput,
  ListBatchesInput,
  UpdateBatchInput,
} from "./schemas/batches.schema";

/** Throws a 404 error unless the user may manage this batch. */
export async function assertCanManageBatch(user: AuthUser, batchId: string) {
  const allowed = await prisma.batch.exists({
    AND: [{ id: batchId }, manageableBatch(user)],
  });

  if (!allowed) {
    throw new NotFoundError("Batch");
  }
}

function assertDateOrder(start?: Date | null, end?: Date | null) {
  if (start && end && end < start) {
    throw new AppError(
      "The end date cannot be before the start date",
      400,
      "INVALID_DATE_RANGE",
    );
  }
}

export async function listBatches(user: Viewer, query: ListBatchesInput) {
  const { page, limit, search, status } = query;

  // AND keeps the access rule separate, so a filter can never replace it.
  const where: Prisma.BatchWhereInput = {
    AND: [
      viewableBatch(user),
      { status, name: { contains: search, mode: "insensitive" } },
    ],
  };

  const [items, total] = await Promise.all([
    prisma.batch.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.batch.count({ where }),
  ]);

  return { items, page, limit, total };
}

export async function getBatch(user: Viewer, id: string) {
  const batch = await prisma.batch.findFirst({
    where: { AND: [{ id }, viewableBatch(user)] },
    include: { teacher: { select: { id: true, name: true } } },
  });

  if (!batch) {
    throw new NotFoundError("Batch");
  }

  return batch;
}

export async function createBatch(user: AuthUser, input: CreateBatchInput) {
  assertDateOrder(input.startDate, input.endDate);

  return prisma.batch.create({
    data: { ...input, teacherId: user.id, joinCode: generateJoinCode() },
  });
}

/** Replaces the code. Students who entered with the old one lose access. */
export async function regenerateJoinCode(user: AuthUser, id: string) {
  await assertCanManageBatch(user, id);

  return prisma.batch.update({
    where: { id },
    data: { joinCode: generateJoinCode() },
  });
}

/** Checks that a code opens a classroom, and returns that classroom. */
export async function findBatchByJoinCode(joinCode: string) {
  const batch = await prisma.batch.findFirst({
    where: viewableBatch({ role: "STUDENT", joinCodes: [joinCode] }),
    select: { id: true, name: true },
  });

  if (!batch) {
    throw new AppError(
      "No classroom has this code. Check it with your teacher",
      404,
      "INVALID_JOIN_CODE",
    );
  }

  return batch;
}

/** Batches are archived through their status; they are never deleted. */
export async function updateBatch(
  user: AuthUser,
  id: string,
  input: UpdateBatchInput,
) {
  await assertCanManageBatch(user, id);

  // Only one date may have been sent, so compare against the stored one too.
  const current = await prisma.batch.findUniqueOrThrow({ where: { id } });
  const next = { ...current, ...input };
  assertDateOrder(next.startDate, next.endDate);

  return prisma.batch.update({ where: { id }, data: input });
}
