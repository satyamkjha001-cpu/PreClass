import "server-only";

import type { Prisma } from "@/generated/prisma/client";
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
import { askForPdfNotes, formatPdfNotes } from "./pdf-notes-ai";

const PLACEHOLDER = "The AI is writing these notes. Refresh in a minute.";
const PDF_NOTES_PREFIX = "Notes: ";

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

  return writeDraft(
    user,
    lessonId,
    {
      title: "AI notes",
      // Notes from a PDF have their own limit.
      sameNotes: { NOT: { title: { startsWith: PDF_NOTES_PREFIX } } },
    },
    async () => {
      const { model, answer } = await askForNotes({
        topicTitle: lesson.topic.title,
        classTitle: lesson.title,
        prerequisites,
        pages,
      });

      return {
        model,
        notes: formatNotes(
          answer,
          prerequisites.map(({ title }) => title),
        ),
      };
    },
  );
}

/**
 * Lets the AI turn one PDF into full study notes, with an explanation of
 * every part. The result is a DRAFT in the PDF's class.
 */
export async function generatePdfNotes(user: AuthUser, documentId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      lesson: { topic: { course: { batch: manageableBatch(user) } } },
    },
    select: {
      title: true,
      status: true,
      pageCount: true,
      lessonId: true,
      lesson: { select: { topic: { select: { title: true } } } },
      pages: {
        where: { text: { not: "" } },
        select: { pageNumber: true, text: true },
        orderBy: { pageNumber: "asc" },
      },
    },
  });

  if (!document) {
    throw new NotFoundError("Document");
  }

  const { pages, lessonId } = document;

  if (document.status !== "PROCESSED" || pages.length === 0) {
    throw new ConflictError("This PDF has no text for the AI to read");
  }

  if (
    pages.reduce((sum, { text }) => sum + text.length, 0) > MAX_AI_TEXT_LENGTH
  ) {
    throw new ConflictError("This PDF has too much text. Split it into parts");
  }

  const title = `${PDF_NOTES_PREFIX}${document.title}`.slice(0, 150).trim();

  return writeDraft(
    user,
    lessonId,
    { title, sameNotes: { title } },
    async () => {
      const { model, answer } = await askForPdfNotes({
        title: document.title,
        topicTitle: document.lesson.topic.title,
        pages,
      });
      const content = formatPdfNotes(answer, document.pageCount ?? 0);

      return { model, notes: content ? { title, content } : null };
    },
  );
}

type DraftKind = {
  title: string;
  /** Finds earlier notes of the same kind, which must be some minutes old. */
  sameNotes: Prisma.RevisionMaterialWhereInput;
};

type WrittenNotes = {
  model: string;
  notes: { title: string; content: string } | null;
};

/** Saves a placeholder, asks the AI, then fills in or removes the draft. */
async function writeDraft(
  user: AuthUser,
  lessonId: string,
  kind: DraftKind,
  askForContent: () => Promise<WrittenNotes>,
) {
  const draft = await reserveDraft(user, lessonId, kind);

  try {
    const { model, notes } = await askForContent();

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
function reserveDraft(
  user: AuthUser,
  lessonId: string,
  { title, sameNotes }: DraftKind,
) {
  return prisma.$transaction(
    async (tx) => {
      const isTooSoon = await tx.revisionMaterial.exists({
        lessonId,
        aiModel: { not: null },
        createdAt: { gt: new Date(Date.now() - AI_WAIT_MINUTES * 60 * 1000) },
        AND: sameNotes,
      });

      if (isTooSoon) {
        throw new AppError(
          `The AI just wrote these notes. Wait ${AI_WAIT_MINUTES} minutes before trying again`,
          HTTP_STATUS.TOO_MANY_REQUESTS,
          "TOO_MANY_REQUESTS",
        );
      }

      return tx.revisionMaterial.create({
        data: {
          title,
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
