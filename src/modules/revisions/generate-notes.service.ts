import "server-only";

import { prisma } from "@/server/db/prisma";
import { aiErrors } from "@/server/ai/ai-errors";
import { AI_WAIT_MINUTES, MAX_AI_TEXT_LENGTH } from "@/server/ai/ai-types";
import {
  AppError,
  ConflictError,
  NotFoundError,
} from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";
import type { AuthUser } from "@/server/middleware/authentication";
import { manageableBatch } from "@/server/middleware/authorization";
import { askForNotes, formatNotes } from "./notes-ai";

const PLACEHOLDER = "The AI is writing these notes. Refresh in a minute.";

/**
 * Lets the AI write revision notes about the topic's prerequisites. The
 * result is a DRAFT, so it goes through the same review as other material.
 */
export async function generateNotes(user: AuthUser, lessonId: string) {
  const lesson = await prisma.lesson.findFirst({
    where: {
      id: lessonId,
      topic: { course: { batch: manageableBatch(user) } },
    },
    select: {
      title: true,
      topic: {
        select: {
          title: true,
          prerequisites: {
            where: { status: "FOUND" },
            select: {
              explanation: true,
              prerequisiteTopic: { select: { title: true } },
            },
            orderBy: [
              { prerequisiteTopic: { order: "asc" } },
              { createdAt: "asc" },
            ],
          },
        },
      },
      documents: {
        where: { status: "PROCESSED" },
        select: {
          pages: {
            where: { text: { not: "" } },
            select: { pageNumber: true, text: true },
            orderBy: { pageNumber: "asc" },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!lesson) {
    throw new NotFoundError("Lesson");
  }

  const prerequisites = lesson.topic.prerequisites.map(
    ({ prerequisiteTopic, explanation }) => ({
      title: prerequisiteTopic.title,
      reason: explanation,
    }),
  );
  const pages = lesson.documents.flatMap((document) => document.pages);

  if (prerequisites.length === 0) {
    throw new ConflictError(
      "Add a prerequisite under “Revise first” before writing notes",
    );
  }

  if (
    pages.reduce((sum, { text }) => sum + text.length, 0) > MAX_AI_TEXT_LENGTH
  ) {
    throw new ConflictError("The PDFs of this class have too much text");
  }

  const draft = await reserveDraft(user, lessonId);

  try {
    const { model, answer } = await askForNotes({
      topicTitle: lesson.topic.title,
      classTitle: lesson.title,
      prerequisites,
      pages,
    });
    const notes = formatNotes(
      answer,
      prerequisites.map(({ title }) => title),
    );

    if (!notes) {
      throw aiErrors.noAnswer();
    }

    // Never overwrite something the teacher did in the meantime.
    const { count } = await prisma.revisionMaterial.updateMany({
      where: { id: draft.id, status: "DRAFT", content: PLACEHOLDER },
      data: { ...notes, aiModel: model },
    });

    if (count === 0) {
      throw new ConflictError("The draft was changed while the AI was writing");
    }

    return { id: draft.id };
  } catch (error) {
    await prisma.revisionMaterial.deleteMany({
      where: { id: draft.id, content: PLACEHOLDER },
    });
    throw error;
  }
}

/**
 * Creates the draft before the paid request. Serializable: of two clicks at
 * the same moment, the database lets only one create its draft.
 */
function reserveDraft(user: AuthUser, lessonId: string) {
  return prisma.$transaction(
    async (tx) => {
      const isTooSoon = await tx.revisionMaterial.exists({
        lessonId,
        aiModel: { not: null },
        createdAt: { gt: new Date(Date.now() - AI_WAIT_MINUTES * 60 * 1000) },
      });

      if (isTooSoon) {
        throw new AppError(
          `The AI just wrote notes for this class. Wait ${AI_WAIT_MINUTES} minutes before trying again`,
          HTTP_STATUS.TOO_MANY_REQUESTS,
          "TOO_MANY_REQUESTS",
        );
      }

      return tx.revisionMaterial.create({
        data: {
          title: "AI notes",
          content: PLACEHOLDER,
          aiModel: "pending",
          lessonId,
          createdById: user.id,
        },
        select: { id: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
