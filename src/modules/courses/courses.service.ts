import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  assertCanManageBatch,
  getBatch,
} from "@/modules/batches/batches.service";
import { deleteWithFiles } from "@/modules/documents/document-files";
import { prisma } from "@/server/db/prisma";
import { NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableCourse,
  type Viewer,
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

export async function listCourses(user: Viewer, batchId: string) {
  await getBatch(user, batchId); // 404 when the batch is not visible

  return prisma.course.findMany({
    where: { AND: [{ batchId }, viewableCourse(user)] },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCourse(user: Viewer, id: string) {
  const course = await prisma.course.findFirst({
    where: { AND: [{ id }, viewableCourse(user)] },
  });

  if (!course) {
    throw new NotFoundError("Course");
  }

  return course;
}

/** Loads topics in order, each with its classes in order. */
function withTopicsAndClasses(viewer: Viewer) {
  return {
    topics: {
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      include: {
        lessons: {
          where: viewer.role === "STUDENT" ? { isPublished: true } : {},
          orderBy: [{ order: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            title: true,
            isPublished: true,
            _count: {
              select: {
                revisionMaterials: { where: { status: "PUBLISHED" } },
              },
            },
          },
        },
      },
    },
  } satisfies Prisma.CourseInclude;
}

/** Everything in a classroom: courses, their topics, and their classes. */
export async function listCourseOutlines(viewer: Viewer, batchId: string) {
  return prisma.course.findMany({
    where: { AND: [{ batchId }, viewableCourse(viewer)] },
    include: withTopicsAndClasses(viewer),
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCourseOutline(viewer: Viewer, id: string) {
  const course = await prisma.course.findFirst({
    where: { AND: [{ id }, viewableCourse(viewer)] },
    include: withTopicsAndClasses(viewer),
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

/** Also deletes the course's topics, lessons, revision material and PDFs. */
export async function deleteCourse(user: AuthUser, id: string) {
  await assertCanManageCourse(user, id);
  await deleteWithFiles({ lesson: { topic: { courseId: id } } }, () =>
    prisma.course.delete({ where: { id } }),
  );
}
