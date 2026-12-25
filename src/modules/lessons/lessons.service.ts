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

/** Throws a 404 error unless the user may manage all of these lessons. */
export async function assertCanManageLessons(
  user: AuthUser,
  lessonIds: string[],
) {
  const count = await prisma.lesson.count({
    where: {
      id: { in: lessonIds },
      topic: { course: { batch: manageableBatch(user) } },
    },
  });

  if (count !== new Set(lessonIds).size) {
    throw new NotFoundError("Lesson");
  }
}

/** Every class of the teacher, in all classrooms, to choose from. */
export async function listManageableLessons(user: AuthUser) {
  const lessons = await prisma.lesson.findMany({
    where: { topic: { course: { batch: manageableBatch(user) } } },
    select: {
      id: true,
      title: true,
      topic: {
        select: {
          title: true,
          course: { select: { title: true, batch: { select: { name: true } } } },
        },
      },
    },
    orderBy: [
      { topic: { course: { batch: { name: "asc" } } } },
      { topic: { course: { title: "asc" } } },
      { topic: { order: "asc" } },
      { order: "asc" },
    ],
  });

  return lessons.map(({ id, title, topic }) => ({
    id,
    title,
    topicTitle: topic.title,
    courseTitle: topic.course.title,
    classroomName: topic.course.batch.name,
  }));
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
