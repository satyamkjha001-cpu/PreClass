import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { ForbiddenError } from "@/server/errors/app-error";
import type { AuthUser } from "./authentication";

/**
 * Access rules for the whole application.
 *
 * Every course, topic, lesson and revision belongs to exactly one batch, so
 * access is always decided by the batch. Services add these filters to their
 * database queries, which means unauthorized rows are never loaded.
 */

/** Throws a 403 error unless the user is a teacher or an admin. */
export function requireStaff(user: AuthUser): void {
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    throw new ForbiddenError();
  }
}

/** Batches the user may change: their own, or every batch for an admin. */
export function manageableBatch(user: AuthUser): Prisma.BatchWhereInput {
  requireStaff(user);

  return user.role === "ADMIN" ? {} : { teacherId: user.id };
}

/** Batches the user may read. Students need an active enrollment. */
export function viewableBatch(user: AuthUser): Prisma.BatchWhereInput {
  if (user.role === "STUDENT") {
    return {
      status: { not: "ARCHIVED" },
      enrollments: { some: { studentId: user.id, status: "ACTIVE" } },
    };
  }

  return manageableBatch(user);
}

/** Students only see published courses. */
export function viewableCourse(user: AuthUser): Prisma.CourseWhereInput {
  return {
    batch: viewableBatch(user),
    ...(user.role === "STUDENT" && { isPublished: true }),
  };
}

/** Students only see published lessons inside published courses. */
export function viewableLesson(user: AuthUser): Prisma.LessonWhereInput {
  return {
    topic: { course: viewableCourse(user) },
    ...(user.role === "STUDENT" && { isPublished: true }),
  };
}

/** Students only see revision material a teacher has published. */
export function viewableRevision(
  user: AuthUser,
): Prisma.RevisionMaterialWhereInput {
  return {
    lesson: viewableLesson(user),
    ...(user.role === "STUDENT" && { status: "PUBLISHED" }),
  };
}
