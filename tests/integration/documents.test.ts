/**
 * PDF upload, privacy and deletion, against the real route handlers and a
 * real database. Skipped unless TEST_DATABASE_URL is set (see api.test.ts).
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { NextRequest } from "next/server";
import { makePdf } from "../helpers/pdf";

const databaseUrl = process.env.TEST_DATABASE_URL;
const TEACHER_CODE = "integration-test-code";

type Options = {
  method?: string;
  body?: unknown;
  cookie?: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
};

/** Calls a route handler. A FormData body is sent the way a browser does. */
async function send(handler: unknown, options: Options = {}) {
  const { method = "GET", body, cookie, params = {}, headers } = options;
  const encoded =
    body === undefined
      ? undefined
      : new Response(body instanceof FormData ? body : JSON.stringify(body));
  const bytes = encoded && (await encoded.arrayBuffer());
  const request = new NextRequest("http://localhost:3000/api/test", {
    method,
    body: bytes,
    headers: {
      ...(cookie && { cookie }),
      ...(encoded && {
        "content-type": encoded.headers.get("content-type") ?? "",
        "content-length": String(bytes?.byteLength),
      }),
      ...headers,
    },
  });

  return (handler as (r: NextRequest, c: object) => Promise<Response>)(
    request,
    { params: Promise.resolve(params) },
  );
}

test("PDF documents", { skip: !databaseUrl }, async (t) => {
  const storage = await mkdtemp(path.join(tmpdir(), "preclass-test-"));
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
  const uploadRoute = await import("@/app/api/lessons/[id]/documents/route");
  const documentRoute = await import("@/app/api/documents/[id]/route");
  const fileRoute = await import("@/app/api/documents/[id]/file/route");
  const topicRoute = await import("@/app/api/topics/[id]/route");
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
  const lesson = await prisma.lesson.create({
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
              createdBy: { connect: { id: teacher.id } },
              batch: {
                create: { name: "2026B1", joinCode, teacherId: teacher.id },
              },
            },
          },
        },
      },
    },
  });

  const upload = (
    bytes: Uint8Array<ArrayBuffer>,
    options: Options & { type?: string; name?: string } = {},
  ) => {
    const { type = "application/pdf", name = "notes.pdf", ...rest } = options;
    const form = new FormData();
    form.set("title", "Lecture notes");
    form.set("file", new File([bytes], name, { type }));

    return send(uploadRoute.POST, {
      method: "POST",
      cookie: teacher.cookie,
      params: { id: lesson.id },
      body: form,
      ...rest,
    });
  };
  const open = (id: string, cookie = "") =>
    send(fileRoute.GET, { cookie, params: { id } });
  const student = `preclass_classrooms=${joinCode}`;
  const pdf = makePdf(["Binary trees", "Recursion"]);
  let documentId = "";

  await t.test("a PDF is stored with its text page by page", async () => {
    const response = await upload(pdf, { name: 'nötes "1".pdf' });
    const { data } = await response.json();
    documentId = data.id;

    assert.equal(response.status, 201);
    assert.equal(data.status, "PROCESSED");
    assert.equal(data.isPublished, false);
    assert.equal("storageKey" in data, false);

    const pages = await prisma.documentPage.findMany({
      where: { documentId },
      orderBy: { pageNumber: "asc" },
    });
    assert.deepEqual(
      pages.map(({ pageNumber, text }) => [pageNumber, text]),
      [
        [1, "Binary trees"],
        [2, "Recursion"],
      ],
    );
  });

  await t.test("a scanned PDF is kept and marked", async () => {
    const { data } = await (await upload(makePdf([""]))).json();

    assert.equal(data.status, "FAILED");
    assert.match(data.failureReason, /No readable text/);
  });

  await t.test("bad uploads are refused and leave no file", async () => {
    const before = (await readdir(storage)).length;
    const text = new TextEncoder().encode("just text");
    const status = async (response: Promise<Response>) =>
      (await response).status;

    assert.equal(await status(upload(text)), 400); // Fake PDF
    assert.equal(await status(upload(pdf, { type: "text/plain" })), 400);
    assert.equal(
      await status(
        upload(pdf, { headers: { "content-length": "30000000" } }),
      ),
      413,
    );
    assert.equal(await status(upload(pdf, { cookie: "" })), 401);
    assert.equal(
      await status(upload(pdf, { cookie: otherTeacher.cookie })),
      404,
    );
    assert.equal((await readdir(storage)).length, before);
  });

  await t.test("only the right people can open the file", async () => {
    const response = await open(documentId, teacher.cookie);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/pdf");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), pdf);

    assert.equal((await open(documentId)).status, 404);
    assert.equal((await open(documentId, otherTeacher.cookie)).status, 404);
    assert.equal((await open(documentId, student)).status, 404); // Hidden

    const show = await send(documentRoute.PATCH, {
      method: "PATCH",
      cookie: teacher.cookie,
      params: { id: documentId },
      body: { isPublished: true },
    });
    assert.equal(show.status, 200);
    assert.equal((await open(documentId, student)).status, 200);
    assert.equal((await open(documentId)).status, 404);

    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { isPublished: false },
    });
    assert.equal((await open(documentId, student)).status, 404);
  });

  await t.test("deleting removes the files too", async () => {
    const remove = (handler: unknown, id: string, cookie: string) =>
      send(handler, { method: "DELETE", cookie, params: { id } });

    assert.equal((await readdir(storage)).length, 2);
    assert.equal(
      (await remove(documentRoute.DELETE, documentId, otherTeacher.cookie))
        .status,
      404,
    );
    assert.equal(
      (await remove(documentRoute.DELETE, documentId, teacher.cookie)).status,
      200,
    );
    assert.equal((await readdir(storage)).length, 1);

    // The scanned PDF goes with its topic.
    await remove(topicRoute.DELETE, lesson.topicId, teacher.cookie);
    assert.equal((await readdir(storage)).length, 0);
  });
});
