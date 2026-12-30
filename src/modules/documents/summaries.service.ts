import "server-only";

import { aiErrors } from "@/server/ai/ai-errors";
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
import type { UpdateSummaryInput } from "./schemas/documents.schema";
import { askForSummary, cleanSummary } from "./summary-ai";

const manageableDocument = (user: AuthUser, id: string) => ({
  id,
  lesson: { topic: { course: { batch: manageableBatch(user) } } },
});

/**
 * Lets the AI summarise a PDF. The result is a DRAFT that only the teacher
 * sees. It replaces an earlier summary, but only after the AI succeeded.
 */
export async function writeSummary(user: AuthUser, id: string) {
  const document = await prisma.document.findFirst({
    where: manageableDocument(user, id),
    select: {
      title: true,
      status: true,
      pageCount: true,
      summaryRequestedAt: true,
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

  const { title, pages } = document;

  if (document.status !== "PROCESSED" || pages.length === 0) {
    throw new ConflictError("This PDF has no text for the AI to read");
  }

  if (
    pages.reduce((sum, { text }) => sum + text.length, 0) > MAX_AI_TEXT_LENGTH
  ) {
    throw new ConflictError("This PDF has too much text. Split it into parts");
  }

  // One atomic update, so a double click cannot start two paid requests.
  const { count } = await prisma.document.updateMany({
    where: {
      id,
      OR: [
        { summaryRequestedAt: null },
        {
          summaryRequestedAt: {
            lt: new Date(Date.now() - AI_WAIT_MINUTES * 60 * 1000),
          },
        },
      ],
    },
    data: { summaryRequestedAt: new Date() },
  });

  if (count === 0) {
    throw new AppError(
      `This PDF was just summarised. Wait ${AI_WAIT_MINUTES} minutes before trying again`,
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "TOO_MANY_REQUESTS",
    );
  }

  try {
    const { model, answer } = await askForSummary({ title, pages });
    const summary = cleanSummary(answer, document.pageCount ?? 0);

    if (!summary.overview) {
      throw aiErrors.noAnswer();
    }

    await prisma.document.update({
      where: { id },
      data: { summary, summaryStatus: "DRAFT", summaryModel: model },
    });
  } catch (error) {
    // Nothing was saved, so let the teacher try again without waiting.
    await prisma.document.updateMany({
      where: { id },
      data: { summaryRequestedAt: document.summaryRequestedAt },
    });
    throw error;
  }
}

/** Approves, hides or edits a summary. Saving an edit also approves it. */
export async function updateSummary(
  user: AuthUser,
  id: string,
  input: UpdateSummaryInput,
) {
  const { count } = await prisma.document.updateMany({
    where: { ...manageableDocument(user, id), summaryStatus: { not: null } },
    data:
      "status" in input
        ? { summaryStatus: input.status }
        : { summary: input.summary, summaryStatus: "APPROVED" },
  });

  if (count === 0) {
    throw new NotFoundError("Summary");
  }
}
