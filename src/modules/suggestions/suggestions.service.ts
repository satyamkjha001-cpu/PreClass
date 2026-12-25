import "server-only";

import {
  getManageableTopic,
  linkPrerequisite,
} from "@/modules/topics/topics.service";
import { AI_WAIT_MINUTES, MAX_AI_TEXT_LENGTH } from "@/server/ai/ai-types";
import { prisma } from "@/server/db/prisma";
import {
  AppError,
  ConflictError,
  NotFoundError,
} from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";
import type { AuthUser } from "@/server/middleware/authentication";
import { manageableBatch } from "@/server/middleware/authorization";
import { cleanSuggestions } from "./clean-suggestions";
import { askForPrerequisites } from "./prerequisite-ai";
import type { DecideSuggestionInput } from "./schemas/suggestions.schema";

/** Suggestions waiting for the teacher's decision. */
export async function listPendingSuggestions(user: AuthUser, topicId: string) {
  await getManageableTopic(user, topicId);

  return prisma.prerequisiteSuggestion.findMany({
    where: { topicId, status: "PENDING" },
    include: {
      document: { select: { id: true, title: true } },
      matchedTopic: { select: { id: true, title: true } },
    },
    orderBy: [{ createdAt: "asc" }, { title: "asc" }],
  });
}

/**
 * Asks the AI which prerequisites a PDF needs and stores them for review.
 * Undecided suggestions from an earlier run of the same PDF are replaced.
 */
export async function suggestPrerequisites(user: AuthUser, documentId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      lesson: { topic: { course: { batch: manageableBatch(user) } } },
    },
    select: {
      status: true,
      suggestionsRequestedAt: true,
      pages: {
        where: { text: { not: "" } },
        select: { pageNumber: true, text: true },
        orderBy: { pageNumber: "asc" },
      },
      lesson: {
        select: {
          title: true,
          topic: { select: { id: true, title: true, courseId: true } },
        },
      },
    },
  });

  if (!document) {
    throw new NotFoundError("Document");
  }

  const { pages, lesson } = document;
  const { topic } = lesson;

  if (document.status !== "PROCESSED" || pages.length === 0) {
    throw new ConflictError("This PDF has no text for the AI to read");
  }

  if (pages.reduce((sum, { text }) => sum + text.length, 0) > MAX_AI_TEXT_LENGTH) {
    throw new ConflictError("This PDF has too much text. Split it into parts");
  }

  // One atomic update, so a double click cannot start two paid requests.
  const { count } = await prisma.document.updateMany({
    where: {
      id: documentId,
      OR: [
        { suggestionsRequestedAt: null },
        {
          suggestionsRequestedAt: {
            lt: new Date(Date.now() - AI_WAIT_MINUTES * 60 * 1000),
          },
        },
      ],
    },
    data: { suggestionsRequestedAt: new Date() },
  });

  if (count === 0) {
    throw new AppError(
      `This PDF was just sent to the AI. Wait ${AI_WAIT_MINUTES} minutes before trying again`,
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "TOO_MANY_REQUESTS",
    );
  }

  try {
    const [courseTopics, links, excluded] = await Promise.all([
      prisma.topic.findMany({
        where: { courseId: topic.courseId, id: { not: topic.id } },
        select: { id: true, title: true },
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      }),
      prisma.topicPrerequisite.findMany({
        where: { topic: { courseId: topic.courseId } },
        select: { topicId: true, prerequisiteTopicId: true },
      }),
      prisma.prerequisiteSuggestion.findMany({
        where: {
          topicId: topic.id,
          OR: [
            { status: "REJECTED" },
            { status: "PENDING", documentId: { not: documentId } },
          ],
        },
        select: { title: true },
      }),
    ]);
    const excludedTitles = excluded.map(({ title }) => title);
    const answer = await askForPrerequisites({
      topicTitle: topic.title,
      classTitle: lesson.title,
      courseTopics: courseTopics.map(({ title }) => title),
      excludedTitles,
      pages,
    });
    const suggestions = cleanSuggestions(answer.suggestions, {
      topicId: topic.id,
      courseTopics,
      links,
      excludedTitles,
      pageNumbers: pages.map(({ pageNumber }) => pageNumber),
    });

    await prisma.$transaction([
      prisma.prerequisiteSuggestion.deleteMany({
        where: { documentId, status: "PENDING" },
      }),
      prisma.prerequisiteSuggestion.createMany({
        data: suggestions.map((suggestion) => ({
          ...suggestion,
          topicId: topic.id,
          documentId,
          aiModel: answer.model,
        })),
      }),
    ]);

    return { count: suggestions.length };
  } catch (error) {
    // Nothing was saved, so let the teacher try again without waiting.
    await prisma.document.updateMany({
      where: { id: documentId },
      data: { suggestionsRequestedAt: document.suggestionsRequestedAt },
    });
    throw error;
  }
}

/** Accepting links the topic, creating it first when topicId is null. */
export async function decideSuggestion(
  user: AuthUser,
  id: string,
  input: DecideSuggestionInput,
) {
  const suggestion = await prisma.prerequisiteSuggestion.findFirst({
    where: { id, topic: { course: { batch: manageableBatch(user) } } },
    include: { topic: { select: { courseId: true } } },
  });

  if (!suggestion) {
    throw new NotFoundError("Suggestion");
  }

  const { title, topicId, explanation } = suggestion;
  const { courseId } = suggestion.topic;

  // Serializable is required by linkPrerequisite().
  await prisma.$transaction(
    async (tx) => {
      const { count } = await tx.prerequisiteSuggestion.updateMany({
        where: { id, status: "PENDING" },
        data: { status: input.status, decidedAt: new Date() },
      });

      if (count === 0) {
        throw new ConflictError("This suggestion was already decided");
      }

      if (input.status === "REJECTED") {
        return;
      }

      let prerequisiteTopicId = input.topicId;

      if (prerequisiteTopicId === null) {
        if (await tx.topic.exists({ courseId, title })) {
          throw new ConflictError(
            "This course already has a topic with this name. Choose it instead",
          );
        }

        const created = await tx.topic.create({ data: { courseId, title } });
        prerequisiteTopicId = created.id;
      } else if (
        !(await tx.topic.exists({ id: prerequisiteTopicId, courseId }))
      ) {
        throw new NotFoundError("Topic");
      }

      await linkPrerequisite(
        tx,
        courseId,
        { topicId, prerequisiteTopicId },
        { status: "FOUND", explanation },
      );
    },
    { isolationLevel: "Serializable" },
  );
}
