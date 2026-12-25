import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { assertCanManageBatch } from "@/modules/batches/batches.service";
import { prisma } from "@/server/db/prisma";
import { ConflictError, NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import { manageableBatch } from "@/server/middleware/authorization";
import type {
  CreateEnrollmentInput,
  ListEnrollmentsInput,
  UpdateEnrollmentInput,
} from "./schemas/enrollments.schema";

const withStudent = {
  student: { select: { id: true, name: true, email: true } },
} satisfies Prisma.EnrollmentInclude;

export async function listEnrollments(
  user: AuthUser,
  batchId: string,
  query: ListEnrollmentsInput,
) {
  await assertCanManageBatch(user, batchId);

  const { page, limit, search, status } = query;
  const where: Prisma.EnrollmentWhereInput = {
    batchId,
    status,
    ...(search && {
      student: {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
        ],
      },
    }),
  };

  const [items, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: withStudent,
      orderBy: [{ student: { name: "asc" } }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.enrollment.count({ where }),
  ]);

  return { items, page, limit, total };
}

/** Adds a student to a batch, or reactivates an earlier enrollment. */
export async function enrollStudent(
  user: AuthUser,
  batchId: string,
  { email }: CreateEnrollmentInput,
) {
  await assertCanManageBatch(user, batchId);

  const student = await prisma.user.findFirst({
    where: { email, role: "STUDENT" },
    select: { id: true },
  });

  if (!student) {
    throw new NotFoundError("Student account");
  }

  const key = { studentId: student.id, batchId };

  if (await prisma.enrollment.exists({ ...key, status: "ACTIVE" })) {
    throw new ConflictError("This student is already enrolled in the batch");
  }

  return prisma.enrollment.upsert({
    where: { studentId_batchId: key },
    create: key,
    update: { status: "ACTIVE" },
    include: withStudent,
  });
}

/** Setting INACTIVE or REMOVED ends the student's access immediately. */
export async function updateEnrollment(
  user: AuthUser,
  id: string,
  { status }: UpdateEnrollmentInput,
) {
  const allowed = await prisma.enrollment.exists({
    id,
    batch: manageableBatch(user),
  });

  if (!allowed) {
    throw new NotFoundError("Enrollment");
  }

  return prisma.enrollment.update({
    where: { id },
    data: { status },
    include: withStudent,
  });
}
