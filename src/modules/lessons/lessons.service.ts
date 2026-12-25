import "server-only";

import { deleteWithFiles } from "@/modules/documents/document-files";
import { getManageableTopic, getTopic } from "@/modules/topics/topics.service";
import { prisma } from "@/server/db/prisma";
import { NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableLesson,
  type Viewer,
} from "@/server/middleware/authorization";
import type {
  CreateLessonInput,
  UpdateLessonInput,
} from "./schemas/lessons.schema";

/** Throws a 404 error unless the user may manage this lesson. */
export async function assertCanManageLesson(user: AuthUser, lessonId: string) {
  const allowed = await prisma.lesson.exists({
    id: lessonId,
    topic: { course: { batch: manageableBatch(user) } },
  });

  if (!allowed) {
    throw new NotFoundError("Lesson");
  }
}

export async function listLessons(user: Viewer, topicId: string) {
  await getTopic(user, topicId); // 404 when the topic is not visible

  return prisma.lesson.findMany({
    where: { AND: [{ topicId }, viewableLesson(user)] },
    omit: { content: true }, // Can be long; loaded with a single lesson.
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function getLesson(user: Viewer, id: string) {
  const lesson = await prisma.lesson.findFirst({
    where: { AND: [{ id }, viewableLesson(user)] },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson");
  }

  return lesson;
}

export async function createLesson(
  user: AuthUser,
  topicId: string,
  input: CreateLessonInput,
) {
  await getManageableTopic(user, topicId);

  return prisma.lesson.create({ data: { ...input, topicId } });
}

export async function updateLesson(
  user: AuthUser,
  id: string,
  input: UpdateLessonInput,
) {
  await assertCanManageLesson(user, id);

  return prisma.lesson.update({ where: { id }, data: input });
}

/** Also deletes the lesson's PDFs and revision material. */
export async function deleteLesson(user: AuthUser, id: string) {
  await assertCanManageLesson(user, id);
  await deleteWithFiles({ lessonId: id }, () =>
    prisma.lesson.delete({ where: { id } }),
  );
}
