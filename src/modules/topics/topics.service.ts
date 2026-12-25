import "server-only";

import {
  assertCanManageCourse,
  getCourse,
} from "@/modules/courses/courses.service";
import { deleteWithFiles } from "@/modules/documents/document-files";
import { prisma, type TransactionClient } from "@/server/db/prisma";
import { ConflictError, NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableCourse,
  type Viewer,
} from "@/server/middleware/authorization";
import { wouldCreateCycle, type PrerequisiteLink } from "./prerequisite-graph";
import type {
  CreateTopicInput,
  SetPrerequisiteInput,
  UpdateTopicInput,
} from "./schemas/topics.schema";

/** Returns the topic's course, or throws 404 if the user may not manage it. */
export async function getManageableTopic(user: AuthUser, topicId: string) {
  const topic = await prisma.topic.findFirst({
    where: { id: topicId, course: { batch: manageableBatch(user) } },
    select: { id: true, courseId: true },
  });

  if (!topic) {
    throw new NotFoundError("Topic");
  }

  return topic;
}

export async function listTopics(user: Viewer, courseId: string) {
  await getCourse(user, courseId); // 404 when the course is not visible

  return prisma.topic.findMany({
    where: { courseId },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
}

export async function getTopic(user: Viewer, id: string) {
  const topic = await prisma.topic.findFirst({
    where: { id, course: viewableCourse(user) },
    include: {
      course: { select: { batchId: true } },
      prerequisites: {
        // Students only see links the teacher has confirmed.
        where: user.role === "STUDENT" ? { status: "FOUND" } : undefined,
        include: {
          prerequisiteTopic: {
            select: { id: true, title: true, estimatedMinutes: true },
          },
        },
      },
    },
  });

  if (!topic) {
    throw new NotFoundError("Topic");
  }

  return topic;
}

export async function createTopic(
  user: AuthUser,
  courseId: string,
  input: CreateTopicInput,
) {
  await assertCanManageCourse(user, courseId);

  return prisma.topic.create({ data: { ...input, courseId } });
}

export async function updateTopic(
  user: AuthUser,
  id: string,
  input: UpdateTopicInput,
) {
  await getManageableTopic(user, id);

  return prisma.topic.update({ where: { id }, data: input });
}

/** Also deletes the topic's lessons, revision material and PDFs. */
export async function deleteTopic(user: AuthUser, id: string) {
  await getManageableTopic(user, id);
  await deleteWithFiles({ lesson: { topicId: id } }, () =>
    prisma.topic.delete({ where: { id } }),
  );
}

/**
 * Saves the link unless it would create a loop. Both topics must belong to
 * the course. Call it inside a Serializable transaction: two simultaneous
 * requests must not each pass the check and together create a loop. The
 * database makes one of them fail instead.
 */
export async function linkPrerequisite(
  tx: TransactionClient,
  courseId: string,
  key: PrerequisiteLink,
  input: SetPrerequisiteInput,
) {
  const links = await tx.topicPrerequisite.findMany({
    where: { topic: { courseId } },
    select: { topicId: true, prerequisiteTopicId: true },
  });

  if (wouldCreateCycle(links, key)) {
    throw new ConflictError("This would make the topics depend on each other");
  }

  return tx.topicPrerequisite.upsert({
    where: { topicId_prerequisiteTopicId: key },
    create: { ...key, ...input },
    update: input,
  });
}

/** Links a prerequisite to a topic, or updates the existing link. */
export async function setPrerequisite(
  user: AuthUser,
  topicId: string,
  prerequisiteTopicId: string,
  input: SetPrerequisiteInput,
) {
  const topic = await getManageableTopic(user, topicId);
  const prerequisite = await getManageableTopic(user, prerequisiteTopicId);

  if (topic.courseId !== prerequisite.courseId) {
    throw new ConflictError("Both topics must belong to the same course");
  }

  return prisma.$transaction(
    (tx) =>
      linkPrerequisite(
        tx,
        topic.courseId,
        { topicId, prerequisiteTopicId },
        input,
      ),
    { isolationLevel: "Serializable" },
  );
}

export async function removePrerequisite(
  user: AuthUser,
  topicId: string,
  prerequisiteTopicId: string,
) {
  await getManageableTopic(user, topicId);
  await prisma.topicPrerequisite.delete({
    where: { topicId_prerequisiteTopicId: { topicId, prerequisiteTopicId } },
  });
}
