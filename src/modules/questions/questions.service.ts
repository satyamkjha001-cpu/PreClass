import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { findPages, findSimilar, normalizeText } from "@/lib/text-search";
import { getLesson } from "@/modules/lessons/lessons.service";
import { getManageableTopic } from "@/modules/topics/topics.service";
import { aiErrors } from "@/server/ai/ai-errors";
import { AI_WAIT_MINUTES } from "@/server/ai/ai-types";
import { prisma } from "@/server/db/prisma";
import {
  AppError,
  ConflictError,
  NotFoundError,
} from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  type StudentViewer,
} from "@/server/middleware/authorization";
import { askForAnswer, cleanAnswer, type AiAnswer } from "./answer-ai";
import type {
  AskQuestionInput,
  UpdateQuestionInput,
} from "./schemas/questions.schema";

// Students have no account, so the limit is shared by the classroom.
const MAX_AI_QUESTIONS_PER_HOUR = 30;
// Only the best pages are sent to the AI instead of the whole PDF.
const MAX_PAGES = 4;
const MAX_PAGE_LENGTH = 6000;
const MAX_LISTED = 200;

const VISIBLE = { in: ["UNCHECKED", "APPROVED"] } satisfies
  Prisma.EnumQuestionStatusFilter;

const answerSelect = {
  id: true,
  question: true,
  shortAnswer: true,
  steps: true,
  example: true,
  complexity: true,
  status: true,
  askedCount: true,
  pageNumbers: true,
  document: {
    select: {
      id: true,
      title: true,
      isPublished: true,
      lesson: { select: { isPublished: true } },
    },
  },
} satisfies Prisma.QuestionSelect;

type AnswerRow = Prisma.QuestionGetPayload<{ select: typeof answerSelect }>;

/** Leaves out the PDF when students may not open it (any more). */
function forStudent({ document, status, ...answer }: AnswerRow) {
  return {
    ...answer,
    isChecked: status === "APPROVED",
    document:
      document?.isPublished && document.lesson.isPublished
        ? { id: document.id, title: document.title }
        : null,
  };
}

export type StudentAnswer = ReturnType<typeof forStudent>;

/** "similar" lets the student pick a saved answer before the AI is asked. */
export type AskResult =
  | { type: "answer"; answer: StudentAnswer; related: StudentAnswer[] }
  | { type: "similar"; answers: StudentAnswer[] };

/** Answers students can read about a topic, most asked first. */
export async function listAnswers(viewer: StudentViewer, lessonId: string) {
  const { topicId } = await getLesson(viewer, lessonId);

  return (await findVisibleAnswers(topicId)).map(forStudent);
}

function findVisibleAnswers(topicId: string) {
  return prisma.question.findMany({
    where: { topicId, status: VISIBLE },
    select: answerSelect,
    orderBy: [{ askedCount: "desc" }, { createdAt: "desc" }],
    take: MAX_LISTED,
  });
}

/**
 * Answers a student's question. A saved answer is used when there is one.
 * Otherwise the AI answers it, together with a few related questions, and
 * everything is saved for the whole class.
 */
export async function askQuestion(
  viewer: StudentViewer,
  lessonId: string,
  { question, skipSimilar }: AskQuestionInput,
): Promise<AskResult> {
  const { topicId } = await getLesson(viewer, lessonId);
  const questionKey = normalizeText(question);
  const answers = await findVisibleAnswers(topicId);
  const findRelated = (text: string, exceptId?: string) =>
    findSimilar(
      text,
      answers.filter(({ id }) => id !== exceptId),
      (answer) => answer.question,
      { min: 0.5, limit: 3 },
    ).map(forStudent);

  if (!questionKey) {
    throw new ConflictError("Write your question in words");
  }

  // A crashed request must not block its question forever.
  await prisma.question.deleteMany({
    where: {
      topicId,
      questionKey,
      status: "ANSWERING",
      createdAt: { lt: new Date(Date.now() - AI_WAIT_MINUTES * 60 * 1000) },
    },
  });

  const saved = await prisma.question.findUnique({
    where: { topicId_questionKey: { topicId, questionKey } },
    select: answerSelect,
  });

  if (saved) {
    assertAnswered(saved.status);
    await prisma.question.update({
      where: { id: saved.id },
      data: { askedCount: { increment: 1 } },
    });

    return {
      type: "answer",
      answer: forStudent(saved),
      related: findRelated(saved.question, saved.id),
    };
  }

  if (!skipSimilar) {
    const similar = findRelated(question);

    if (similar.length > 0) {
      return { type: "similar", answers: similar };
    }
  }

  return answerWithAi(topicId, question, questionKey, answers);
}

function assertAnswered(status: AnswerRow["status"]) {
  if (status === "ANSWERING") {
    throw new ConflictError(
      "This question is being answered right now. Try again in a minute",
    );
  }

  if (status === "HIDDEN") {
    throw new ConflictError("Your teacher removed the answer to this question");
  }

  if (status === "OFF_TOPIC") {
    throw offTopicError();
  }
}

const offTopicError = () =>
  new ConflictError("This question is not about this topic");

async function answerWithAi(
  topicId: string,
  question: string,
  questionKey: string,
  answers: AnswerRow[],
): Promise<AskResult> {
  const topic = await prisma.topic.findUniqueOrThrow({
    where: { id: topicId },
    select: { title: true, course: { select: { title: true, batchId: true } } },
  });
  const recentQuestions = await prisma.question.count({
    where: {
      topic: { course: { batchId: topic.course.batchId } },
      sentToAiAt: { gt: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });

  if (recentQuestions >= MAX_AI_QUESTIONS_PER_HOUR) {
    throw new AppError(
      "Your class asked many new questions. Read the saved answers, or try again in an hour",
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "TOO_MANY_REQUESTS",
    );
  }

  const { id } = await reserveQuestion(topicId, question, questionKey);

  try {
    // Only PDFs that students may open, so an answer never reveals a hidden one.
    const pages = await prisma.documentPage.findMany({
      where: {
        text: { not: "" },
        document: { isPublished: true, lesson: { topicId, isPublished: true } },
      },
      select: { pageNumber: true, text: true, documentId: true },
    });
    const excerpts = findPages(question, pages, MAX_PAGES);
    const result = await askForAnswer({
      courseTitle: topic.course.title,
      topicTitle: topic.title,
      question,
      excerpts: excerpts.map(({ text }) => text.slice(0, MAX_PAGE_LENGTH)),
      alreadyAnswered: answers.slice(0, 30).map((answer) => answer.question),
    });

    if (!result.isOnTopic) {
      // Kept, so that asking it again does not cost another request.
      await prisma.question.update({
        where: { id },
        data: { status: "OFF_TOPIC", aiModel: result.model },
      });
      throw offTopicError();
    }

    const toRow = (answer: AiAnswer) => {
      const sources = [...new Set(answer.excerptNumbers)].flatMap(
        (number) => excerpts[number - 1] ?? [],
      );
      const documentId = sources[0]?.documentId ?? null;

      return {
        ...cleanAnswer(answer),
        status: "UNCHECKED" as const,
        aiModel: result.model,
        documentId,
        pageNumbers: sources
          .filter((page) => page.documentId === documentId)
          .map((page) => page.pageNumber)
          .sort((a, b) => a - b),
      };
    };
    const [main, ...related] = result.answers
      .map(toRow)
      .filter((row) => row.question && row.shortAnswer);

    if (!main) {
      throw aiErrors.noAnswer();
    }

    const relatedRows = related.slice(0, 3).map((row) => ({
      ...row,
      topicId,
      questionKey: normalizeText(row.question),
    }));
    const [answer] = await prisma.$transaction([
      prisma.question.update({
        where: { id },
        data: main,
        select: answerSelect,
      }),
      // Skips questions that already have an answer.
      prisma.question.createMany({ data: relatedRows, skipDuplicates: true }),
    ]);
    const savedRelated = await prisma.question.findMany({
      where: {
        topicId,
        id: { not: id },
        status: VISIBLE,
        questionKey: { in: relatedRows.map((row) => row.questionKey) },
      },
      select: answerSelect,
    });

    return {
      type: "answer",
      answer: forStudent(answer),
      related: savedRelated.map(forStudent),
    };
  } catch (error) {
    await prisma.question.deleteMany({ where: { id, status: "ANSWERING" } });
    throw hideSetupProblem(error);
  }
}

/** Saves the question first, so two students cannot pay for the same one. */
async function reserveQuestion(
  topicId: string,
  question: string,
  questionKey: string,
) {
  try {
    return await prisma.question.create({
      data: {
        topicId,
        question,
        questionKey,
        askedCount: 1,
        sentToAiAt: new Date(),
      },
      select: { id: true },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      assertAnswered("ANSWERING");
    }

    throw error;
  }
}

/** Students cannot fix the server's AI settings, so do not mention them. */
function hideSetupProblem(error: unknown) {
  return error instanceof AppError &&
    ["AI_NOT_CONNECTED", "AI_MODEL_NOT_FOUND"].includes(error.code)
    ? new AppError(
        "New questions cannot be answered right now. Please tell your teacher",
        error.statusCode,
        error.code,
      )
    : error;
}

/** Every answer of a topic for its teacher, unchecked ones first. */
export async function listQuestions(user: AuthUser, topicId: string) {
  await getManageableTopic(user, topicId);

  return prisma.question.findMany({
    where: { topicId, status: { in: ["UNCHECKED", "APPROVED", "HIDDEN"] } },
    select: { ...answerSelect, updatedAt: true },
    // The order of the statuses in the database: unchecked, approved, hidden.
    orderBy: [
      { status: "asc" },
      { askedCount: "desc" },
      { createdAt: "desc" },
    ],
    take: MAX_LISTED,
  });
}

async function assertCanManageQuestion(user: AuthUser, id: string) {
  const allowed = await prisma.question.exists({
    id,
    status: { in: ["UNCHECKED", "APPROVED", "HIDDEN"] },
    topic: { course: { batch: manageableBatch(user) } },
  });

  if (!allowed) {
    throw new NotFoundError("Question");
  }
}

export async function updateQuestion(
  user: AuthUser,
  id: string,
  input: UpdateQuestionInput,
) {
  await assertCanManageQuestion(user, id);
  await prisma.question.update({
    where: { id },
    data: "status" in input ? input : { ...input, status: "APPROVED" },
  });
}

/** After deleting, the question can be answered by the AI again. */
export async function deleteQuestion(user: AuthUser, id: string) {
  await assertCanManageQuestion(user, id);
  await prisma.question.delete({ where: { id } });
}
