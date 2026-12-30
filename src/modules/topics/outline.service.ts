import "server-only";

import {
  assertCanManageCourse,
  getCourse,
} from "@/modules/courses/courses.service";
import { prisma } from "@/server/db/prisma";
import { ConflictError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import { DSA_OUTLINE, isDsaCourse } from "./dsa-outline";
import { askForOutline } from "./outline-ai";

const toKey = (title: string) => title.trim().toLowerCase();

/**
 * Adds every usual topic of the course's subject, each with a first class that
 * is hidden from students. DSA has a ready-made outline with prerequisites.
 * For other subjects the AI lists the topics. It does not link prerequisites,
 * because a teacher must confirm those. Existing topics are never changed.
 */
export async function addOutline(user: AuthUser, courseId: string) {
  await assertCanManageCourse(user, courseId);

  const course = await getCourse(user, courseId);
  const existing = await prisma.topic.findMany({
    where: { courseId },
    select: { title: true, order: true },
  });
  const outline = isDsaCourse(course.title)
    ? DSA_OUTLINE
    : await askForOutline({
        title: course.title,
        description: course.description,
        existingTopics: existing.map(({ title }) => title),
      });

  if (!outline) {
    throw new ConflictError(
      "The course title is not a subject. Use a name such as Operating Systems",
    );
  }

  const usedKeys = new Set(existing.map(({ title }) => toKey(title)));
  const newTopics = outline.filter(({ title }) => {
    const isNew = !usedKeys.has(toKey(title));
    usedKeys.add(toKey(title));

    return isNew;
  });

  if (newTopics.length === 0) {
    throw new ConflictError("This course already has all the usual topics");
  }

  const firstOrder = Math.max(-1, ...existing.map(({ order }) => order)) + 1;

  return prisma.$transaction(async (tx) => {
    // After a double click, only one request creates each topic.
    const created = await tx.topic.createManyAndReturn({
      data: newTopics.map(({ title, description }, index) => ({
        title,
        description,
        order: firstOrder + index,
        courseId,
      })),
      skipDuplicates: true,
      select: { id: true, title: true },
    });
    const createdIds = new Map(
      created.map(({ id, title }) => [toKey(title), id]),
    );
    const allTopics = await tx.topic.findMany({
      where: { courseId },
      select: { id: true, title: true },
    });
    const allIds = new Map(allTopics.map(({ id, title }) => [toKey(title), id]));

    await tx.lesson.createMany({
      data: created.map(({ id }) => ({ title: "Class 1", topicId: id })),
    });
    // Only new topics get links, and only to earlier ones, so the topics
    // cannot end up depending on each other.
    await tx.topicPrerequisite.createMany({
      data: newTopics.flatMap(({ title, prerequisites = [] }) => {
        const topicId = createdIds.get(toKey(title));

        return prerequisites.flatMap((prerequisite) => {
          const prerequisiteTopicId = allIds.get(toKey(prerequisite));

          return topicId && prerequisiteTopicId
            ? [{ topicId, prerequisiteTopicId }]
            : [];
        });
      }),
      skipDuplicates: true,
    });

    return { added: created.length };
  });
}
