/**
 * The question bank, from a student's question to the teacher's check. The AI
 * is replaced by a local server. Skipped unless TEST_DATABASE_URL is set.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { aiError, chatAnswer, startFakeAi } from "../helpers/fake-ai";
import { send } from "../helpers/send";

const databaseUrl = process.env.TEST_DATABASE_URL;
const TEACHER_CODE = "integration-test-code";

const aiAnswer = (question: string, excerptNumbers: number[] = []) => ({
  question,
  shortAnswer: `Answer to ${question}`,
  steps: ["First", " "],
  example: "f(1)",
  complexity: null,
  excerptNumbers,
});

test("question bank", { skip: !databaseUrl }, async (t) => {
  const ai = await startFakeAi();
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET = "integration-test-secret-integration-test";
  process.env.TEACHER_INVITE_CODE = TEACHER_CODE;
  process.env.AI_PROVIDER = "gemini";
  process.env.AI_BASE_URL = ai.url;
  process.env.AI_API_KEY = "test-key";
  process.env.AI_MODEL = "";
  t.mock.method(console, "error", () => {}); // Expected failures are logged.

  const { prisma } = await import("@/server/db/prisma");
  after(async () => {
    ai.stop();
    await prisma.$disconnect();
  });

  const registerRoute = await import("@/app/api/auth/register/route");
  const askRoute = await import("@/app/api/lessons/[id]/questions/route");
  const starterRoute = await import("@/app/api/topics/[id]/questions/route");
  const questionRoute = await import("@/app/api/questions/[id]/route");
  const { listAnswers } = await import("@/modules/questions/questions.service");
  const { CLASSROOM_COOKIE } = await import("@/server/auth/classroom-cookie");
  const { generateJoinCode } = await import("@/server/security/join-code");

  const signUp = async () => {
    const response = await send(registerRoute.POST, {
      method: "POST",
      body: {
        name: "Teacher",
        email: `${randomUUID()}@example.com`,
        password: "password-123",
        teacherInviteCode: TEACHER_CODE,
      },
    });

    return {
      id: (await response.json()).data.id as string,
      cookie: (response.headers.get("set-cookie") ?? "").split(";")[0],
    };
  };
  const teacher = await signUp();
  const otherTeacher = await signUp();
  const joinCode = generateJoinCode();
  const course = await prisma.course.create({
    data: {
      title: "DSA",
      isPublished: true,
      createdBy: { connect: { id: teacher.id } },
      batch: { create: { name: "2026B1", joinCode, teacherId: teacher.id } },
    },
  });
  const topic = await prisma.topic.create({
    data: { title: "Recursion", courseId: course.id },
  });
  const pdf = (title: string, isPublished: boolean, texts: string[]) => ({
    title,
    fileName: "notes.pdf",
    mimeType: "application/pdf",
    storageKey: randomUUID(),
    fileSizeBytes: 1,
    status: "PROCESSED" as const,
    isPublished,
    uploadedById: teacher.id,
    pages: {
      create: texts.map((text, index) => ({ pageNumber: index + 1, text })),
    },
  });
  const lesson = await prisma.lesson.create({
    data: {
      title: "Class 1",
      isPublished: true,
      topicId: topic.id,
      documents: {
        create: [
          pdf("Notes", true, ["Exam dates", "A recursion needs a base case"]),
          pdf("Solutions", false, ["Secret recursion base case solution"]),
        ],
      },
    },
  });

  const student = `${CLASSROOM_COOKIE}=${joinCode}`;
  const viewer = { role: "STUDENT" as const, joinCodes: [joinCode] };
  const ask = async (question: string, skipSimilar = false, cookie = student) => {
    const response = await send(askRoute.POST, {
      method: "POST",
      cookie,
      params: { id: lesson.id },
      body: { question, skipSimilar },
    });

    return { status: response.status, ...(await response.json()) };
  };
  const change = async (id: string, cookie: string, body?: unknown) =>
    (
      await send(body ? questionRoute.PATCH : questionRoute.DELETE, {
        method: body ? "PATCH" : "DELETE",
        cookie,
        params: { id },
        body,
      })
    ).status;
  const findRow = (questionKey: string) =>
    prisma.question.findUniqueOrThrow({
      where: { topicId_questionKey: { topicId: topic.id, questionKey } },
    });

  await t.test("only students of the classroom can ask", async () => {
    assert.equal((await ask("What is a base case?", false, "")).status, 404);
    assert.equal((await ask("Hi")).status, 400);
    assert.equal((await ask("?????")).status, 409);
    assert.equal(ai.requests.length, 0);
  });

  await t.test("a failed answer is not saved", async () => {
    ai.reply = aiError(500);
    assert.equal((await ask("What is a base case?")).status, 503);
    ai.reply = aiError(401);
    const refused = await ask("What is a base case?");
    assert.doesNotMatch(refused.message, /AI_API_KEY/);
    assert.equal(await prisma.question.count({ where: { topicId: topic.id } }), 0);
  });

  await t.test("a new question is answered once and saved", async () => {
    ai.requests.length = 0;
    ai.reply = {
      ...chatAnswer({
        isOnTopic: true,
        answers: [
          aiAnswer("What is a base case?", [1, 1, 9]),
          aiAnswer("What is a stack overflow?"),
          aiAnswer("What is tail recursion?"),
        ],
      }),
      delayMs: 300,
    };
    const [first, second] = await Promise.all([
      ask("what is a base case"),
      ask("What is a BASE case?"),
    ]);

    assert.deepEqual([first.status, second.status].sort(), [200, 409]);
    assert.equal(ai.requests.length, 1);

    const { data } = first.status === 200 ? first : second;
    assert.equal(data.type, "answer");
    assert.deepEqual(data.answer.steps, ["First"]);
    assert.equal(data.answer.isChecked, false);
    assert.equal(data.answer.document.title, "Notes");
    assert.deepEqual(data.answer.pageNumbers, [2]);
    assert.equal(data.related.length, 2);

    // Only the fitting page is sent, and never a hidden PDF.
    const [instructions, untrusted, request] = JSON.parse(
      ai.requests[0],
    ).messages;
    assert.match(untrusted.content, /needs a base case/);
    assert.doesNotMatch(untrusted.content, /Exam dates|Secret/);
    assert.doesNotMatch(
      instructions.content + request.content,
      /needs a base case/,
    );
  });

  await t.test("saved and similar questions do not use the AI", async () => {
    ai.requests.length = 0;
    const repeated = await ask("WHAT is a base case ?");
    assert.equal(repeated.data.type, "answer");
    assert.equal((await findRow("what is a base case")).askedCount, 2);

    const similar = await ask("explain base cases please");
    assert.equal(similar.data.type, "similar");
    assert.equal(similar.data.answers[0].question, "What is a base case?");
    assert.equal(ai.requests.length, 0);
  });

  await t.test("a question about something else is refused once", async () => {
    ai.requests.length = 0;
    ai.reply = chatAnswer({ isOnTopic: false, answers: [] });
    assert.equal((await ask("Who won the match?")).status, 409);
    assert.equal((await ask("Who won the match?")).status, 409);
    assert.equal(ai.requests.length, 1);
    assert.equal((await listAnswers(viewer, lesson.id)).length, 3);
  });

  await t.test("only the teacher checks answers", async () => {
    const { id } = await findRow("what is a base case");
    const isChecked = async () =>
      (await listAnswers(viewer, lesson.id)).find((row) => row.id === id)
        ?.isChecked;

    assert.equal(await change(id, student, { status: "APPROVED" }), 401);
    assert.equal(
      await change(id, otherTeacher.cookie, { status: "APPROVED" }),
      404,
    );
    assert.equal(await change(id, teacher.cookie, { status: "ANSWERING" }), 400);
    assert.equal(await isChecked(), false);
    assert.equal(
      await change(id, teacher.cookie, {
        question: "What is a base case?",
        shortAnswer: "It stops the calls",
        steps: [],
        example: null,
        complexity: null,
      }),
      200,
    );
    assert.equal(await isChecked(), true);

    ai.requests.length = 0;
    assert.equal(await change(id, teacher.cookie, { status: "HIDDEN" }), 200);
    assert.equal(await isChecked(), undefined);
    assert.equal((await ask("What is a base case?")).status, 409);
    assert.equal(ai.requests.length, 0);
    assert.equal(await change(id, teacher.cookie), 200);
  });

  await t.test("a PDF hidden later is no longer named", async () => {
    ai.reply = chatAnswer({
      isOnTopic: true,
      answers: [aiAnswer("Why a base case?", [1])],
    });
    assert.equal((await ask("Why a base case?", true)).status, 200);
    await prisma.document.updateMany({
      where: { lessonId: lesson.id },
      data: { isPublished: false },
    });
    const answers = await listAnswers(viewer, lesson.id);
    assert.ok(answers.length > 0);
    assert.ok(answers.every(({ document }) => document === null));
  });

  await t.test("a teacher fills the topic with common questions", async () => {
    const add = async (cookie = teacher.cookie) =>
      (
        await send(starterRoute.POST, {
          method: "POST",
          cookie,
          params: { id: topic.id },
        })
      ).status;
    const questions = async () =>
      (await listAnswers(viewer, lesson.id)).map(({ question }) => question);
    const before = await questions();
    ai.requests.length = 0;
    assert.equal(await add(student), 401);
    assert.equal(await add(otherTeacher.cookie), 404);
    assert.equal(ai.requests.length, 0);

    // A failure can be retried right away and leaves nothing behind.
    ai.reply = aiError(500);
    assert.equal(await add(), 503);
    ai.reply = chatAnswer({ answers: [] });
    assert.equal(await add(), 409);
    assert.deepEqual(await questions(), before);

    ai.requests.length = 0;
    ai.reply = {
      ...chatAnswer({
        answers: [
          aiAnswer("What is direct recursion?"),
          aiAnswer("What is DIRECT recursion"),
          aiAnswer("Why a base case?"), // Already saved
        ],
      }),
      delayMs: 200,
    };
    assert.deepEqual((await Promise.all([add(), add()])).sort(), [201, 429]);
    assert.equal(ai.requests.length, 1);
    assert.match(ai.requests[0], /Why a base case\?/);
    assert.deepEqual(
      (await questions()).sort(),
      [...before, "What is direct recursion?"].sort(),
    );
    assert.equal((await ask("what is direct recursion")).data.type, "answer");
    assert.equal(ai.requests.length, 1);
  });

  await t.test("a classroom has an hourly limit for new questions", async () => {
    await prisma.question.createMany({
      data: Array.from({ length: 30 }, (_, index) => ({
        topicId: topic.id,
        question: "Old",
        questionKey: `old ${index}`,
        status: "OFF_TOPIC" as const,
        sentToAiAt: new Date(),
      })),
    });
    ai.requests.length = 0;
    assert.equal((await ask("What is memoization?")).status, 429);
    assert.equal((await ask("Why a base case?")).status, 200); // Saved
    assert.equal(ai.requests.length, 0);
  });
});
