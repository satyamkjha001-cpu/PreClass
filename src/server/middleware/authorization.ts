import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { AuthUser } from "./authentication";

/**
 * Access rules for the whole application.
 *
 * Every course, topic, lesson and revision belongs to exactly one batch
 * (shown as "classroom" on screen), so access is always decided by the batch.
 * Services add these filters to their database queries, which means
 * unauthorized rows are never loaded.
 */

/** A student has no account, only the classroom codes they entered. */
export type StudentViewer = { role: "STUDENT"; joinCodes: string[] };

/** Anyone who can read content. Changing content requires an AuthUser. */
export type Viewer = AuthUser | StudentViewer;

/** Batches the user may change: their own, or every batch for an admin. */
export function manageableBatch(user: AuthUser): Prisma.BatchWhereInput {
  return user.role === "ADMIN" ? {} : { teacherId: user.id };
}

/** Batches the viewer may read. Students need the current code. */
export function viewableBatch(viewer: Viewer): Prisma.BatchWhereInput {
  if (viewer.role === "STUDENT") {
    return {
      status: { not: "ARCHIVED" },
      joinCode: { in: viewer.joinCodes },
    };
  }

  return manageableBatch(viewer);
}

/** Students only see published courses. */
export function viewableCourse(viewer: Viewer): Prisma.CourseWhereInput {
  return {
    batch: viewableBatch(viewer),
    ...(viewer.role === "STUDENT" && { isPublished: true }),
  };
}

/** Students only see published lessons inside published courses. */
export function viewableLesson(viewer: Viewer): Prisma.LessonWhereInput {
  return {
    topic: { course: viewableCourse(viewer) },
    ...(viewer.role === "STUDENT" && { isPublished: true }),
  };
}

/** Students only see PDFs the teacher has shown to them. */
export function viewableDocument(viewer: Viewer): Prisma.DocumentWhereInput {
  return {
    lesson: viewableLesson(viewer),
    ...(viewer.role === "STUDENT" && { isPublished: true }),
  };
}

/** Students only see revision material a teacher has published. */
export function viewableRevision(
  viewer: Viewer,
): Prisma.RevisionMaterialWhereInput {
  return {
    lesson: viewableLesson(viewer),
    ...(viewer.role === "STUDENT" && { status: "PUBLISHED" }),
  };
}
