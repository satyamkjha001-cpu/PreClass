import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { AppError, NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  requireStaff,
  viewableBatch,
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

export async function listBatches(user: AuthUser, query: ListBatchesInput) {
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

export async function getBatch(user: AuthUser, id: string) {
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
  requireStaff(user);
  assertDateOrder(input.startDate, input.endDate);

  return prisma.batch.create({ data: { ...input, teacherId: user.id } });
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
