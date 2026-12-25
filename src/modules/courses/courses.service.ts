import "server-only";

import {
  assertCanManageBatch,
  getBatch,
} from "@/modules/batches/batches.service";
import { prisma } from "@/server/db/prisma";
import { NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableCourse,
} from "@/server/middleware/authorization";
import type {
  CreateCourseInput,
  UpdateCourseInput,
} from "./schemas/courses.schema";

/** Throws a 404 error unless the user may manage this course. */
export async function assertCanManageCourse(user: AuthUser, courseId: string) {
  const allowed = await prisma.course.exists({
    id: courseId,
    batch: manageableBatch(user),
  });

  if (!allowed) {
    throw new NotFoundError("Course");
  }
}

export async function listCourses(user: AuthUser, batchId: string) {
  await getBatch(user, batchId); // 404 when the batch is not visible

  return prisma.course.findMany({
    where: { AND: [{ batchId }, viewableCourse(user)] },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCourse(user: AuthUser, id: string) {
  const course = await prisma.course.findFirst({
    where: { AND: [{ id }, viewableCourse(user)] },
  });

  if (!course) {
    throw new NotFoundError("Course");
  }

  return course;
}

export async function createCourse(
  user: AuthUser,
  batchId: string,
  input: CreateCourseInput,
) {
  await assertCanManageBatch(user, batchId);

  return prisma.course.create({
    data: { ...input, batchId, createdById: user.id },
  });
}

export async function updateCourse(
  user: AuthUser,
  id: string,
  input: UpdateCourseInput,
) {
  await assertCanManageCourse(user, id);

  return prisma.course.update({ where: { id }, data: input });
}

/** Also deletes the course's topics, lessons and revision material. */
export async function deleteCourse(user: AuthUser, id: string) {
  await assertCanManageCourse(user, id);
  await prisma.course.delete({ where: { id } });
}
