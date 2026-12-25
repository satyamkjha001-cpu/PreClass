/**
 * Adding one Google file to classes in several classrooms. Google is replaced
 * by a stand-in. Skipped unless TEST_DATABASE_URL is set (see api.test.ts).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { makePdf } from "../helpers/pdf";
import { send } from "../helpers/send";

const databaseUrl = process.env.TEST_DATABASE_URL;
const TEACHER_CODE = "integration-test-code";

test("import from Google", { skip: !databaseUrl }, async (t) => {
  const storage = await mkdtemp(path.join(tmpdir(), "preclass-"));
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET = "integration-test-secret-integration-test";
  process.env.TEACHER_INVITE_CODE = TEACHER_CODE;
  process.env.STORAGE_DIR = storage;

  const { prisma } = await import("@/server/db/prisma");
  after(async () => {
    await prisma.$disconnect();
    await rm(storage, { recursive: true });
  });

  const registerRoute = await import("@/app/api/auth/register/route");
  const importRoute = await import("@/app/api/documents/import/route");
  const documentRoute = await import("@/app/api/documents/[id]/route");
  const { listDocuments } = await import(
    "@/modules/documents/documents.service"
  );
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
  const addClass = async (teacherId: string) => {
    const joinCode = generateJoinCode();
    const { id } = await prisma.lesson.create({
      data: {
        title: "Class 1",
        isPublished: true,
        topic: {
          create: {
            title: "Trees",
            course: {
              create: {
                title: "DSA",
                isPublished: true,
                createdBy: { connect: { id: teacherId } },
                batch: { create: { name: joinCode, joinCode, teacherId } },
              },
            },
          },
        },
      },
    });

    return { id, viewer: { role: "STUDENT" as const, joinCodes: [joinCode] } };
  };
  const teacher = await signUp();
  const [first, second, foreign] = [
    await addClass(teacher.id),
    await addClass(teacher.id),
    await addClass((await signUp()).id),
  ];

  let content: BodyInit = makePdf(["Page one", "Page two"]);
  const google = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(content, { headers: { "content-type": "application/pdf" } }),
  );
  const importPdf = async (lessonIds: string[], cookie = teacher.cookie) =>
    send(importRoute.POST, {
      method: "POST",
      cookie,
      body: {
        title: "Notes",
        url: "https://docs.google.com/document/d/1AbC-dEf_2345678901234567890/edit",
        lessonIds,
        isPublished: true,
      },
    });

  await t.test("only the teacher's own classes can be chosen", async () => {
    assert.equal((await importPdf([first.id], "")).status, 401);
    assert.equal((await importPdf([])).status, 400);
    assert.equal((await importPdf([first.id, foreign.id])).status, 404);
    assert.equal(google.mock.callCount(), 0);
    assert.deepEqual(await listDocuments(first.viewer, first.id), []);
  });

  await t.test("a file that is not a PDF leaves nothing behind", async () => {
    content = "not a pdf";
    assert.ok((await importPdf([first.id, second.id])).status >= 400);
    assert.deepEqual(await readdir(storage), []);
    content = makePdf(["Page one", "Page two"]);
  });

  await t.test("every chosen class gets its own copy", async () => {
    google.mock.resetCalls();
    const response = await importPdf([first.id, second.id, second.id]);
    assert.equal(response.status, 201);
    assert.equal(google.mock.callCount(), 1);
    assert.equal((await readdir(storage)).length, 2);

    const [document] = await listDocuments(first.viewer, first.id);
    assert.equal(document.pageCount, 2);
    assert.equal(document.status, "PROCESSED");
    assert.deepEqual(
      (
        await prisma.documentPage.findMany({
          where: { documentId: document.id },
          orderBy: { pageNumber: "asc" },
        })
      ).map(({ text }) => text),
      ["Page one", "Page two"],
    );

    await send(documentRoute.DELETE, {
      method: "DELETE",
      cookie: teacher.cookie,
      params: { id: document.id },
    });
    assert.equal((await listDocuments(second.viewer, second.id)).length, 1);
    assert.equal((await readdir(storage)).length, 1);
  });
});
