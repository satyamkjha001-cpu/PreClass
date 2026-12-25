/**
 * Runs the main teacher-to-student journey against the real route handlers
 * and a real PostgreSQL database.
 *
 * Skipped unless TEST_DATABASE_URL is set. Use a separate test database that
 * already has the schema: the tests add rows and do not remove them.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { NextRequest } from "next/server";

const databaseUrl = process.env.TEST_DATABASE_URL;
const TEACHER_CODE = "integration-test-code";

type Handler = (
  request: NextRequest,
  context: { params: Promise<never> },
) => Promise<Response>;

/** Calls a route handler as a given user and returns status, data, cookie. */
async function call(
  handler: unknown,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
    params?: Record<string, string>;
  } = {},
) {
  const { method = "GET", body, cookie, params = {} } = options;
  const request = new NextRequest("http://localhost:3000/api/test", {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: cookie ? { cookie } : {},
  });
  const response = await (handler as Handler)(request, {
    params: Promise.resolve(params as never),
  });
  const setCookie = response.headers.get("set-cookie") ?? "";

  return {
    status: response.status,
    data: (await response.json()).data,
    setCookie,
    cookie: setCookie.split(";")[0],
  };
}

test("teacher to student journey", { skip: !databaseUrl }, async (t) => {
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET = "integration-test-secret-integration-test";
  process.env.TEACHER_INVITE_CODE = TEACHER_CODE;

  // Imported here because these modules read the environment when loaded.
  const { prisma } = await import("@/server/db/prisma");
  const { getRevision } = await import(
    "@/modules/revisions/revisions.service"
  );
  const { listCourseOutlines } = await import(
    "@/modules/courses/courses.service"
  );
  after(() => prisma.$disconnect());

  const registerRoute = await import("@/app/api/auth/register/route");
  const loginRoute = await import("@/app/api/auth/login/route");
  const meRoute = await import("@/app/api/users/me/route");
  const batchesRoute = await import("@/app/api/batches/route");
  const batchRoute = await import("@/app/api/batches/[id]/route");
  const joinCodeRoute = await import("@/app/api/batches/[id]/join-code/route");
  const studentRoute = await import("@/app/api/student/classrooms/route");
  const coursesRoute = await import("@/app/api/batches/[id]/courses/route");
  const topicsRoute = await import("@/app/api/courses/[id]/topics/route");
  const prerequisiteRoute = await import(
    "@/app/api/topics/[id]/prerequisites/[prerequisiteId]/route"
  );
  const lessonsRoute = await import("@/app/api/topics/[id]/lessons/route");
  const revisionsRoute = await import(
    "@/app/api/lessons/[id]/revisions/route"
  );
  const revisionRoute = await import("@/app/api/revisions/[id]/route");
  const statusRoute = await import("@/app/api/revisions/[id]/status/route");

  const signUp = (label: string, teacherInviteCode = TEACHER_CODE) => {
    const email = `${label}-${randomUUID()}@example.com`;
    const body = { name: label, email, password: "password-123" };

    return call(registerRoute.POST, {
      method: "POST",
      body: { ...body, teacherInviteCode },
    }).then((result) => ({ ...result, email }));
  };

  const teacher = await signUp("teacher");
  const otherTeacher = await signUp("other-teacher");

  await t.test("accounts and sessions", async () => {
    assert.equal(teacher.data.role, "TEACHER");
    assert.equal("passwordHash" in teacher.data, false);
    assert.match(teacher.setCookie, /HttpOnly/i);
    assert.equal((await signUp("faker", "wrong-code")).status, 403);
    assert.equal((await call(meRoute.GET)).status, 401);
    assert.equal(
      (await call(meRoute.GET, { cookie: `${teacher.cookie}x` })).status,
      401,
    );

    const login = (password: string) =>
      call(loginRoute.POST, {
        method: "POST",
        body: { email: teacher.email, password },
      });
    assert.equal((await login("password-123")).status, 200);
    assert.equal((await login("wrong-password")).status, 401);
  });

  const post = (
    handler: unknown,
    cookie: string,
    id: string | undefined,
    body: unknown,
  ) =>
    call(handler, {
      method: "POST",
      cookie,
      body,
      params: id ? { id } : {},
    });

  const batch = await post(batchesRoute.POST, teacher.cookie, undefined, {
    name: "2026B1",
  });
  const batchId: string = batch.data.id;

  await t.test("classrooms are private to their teacher", async () => {
    const read = (cookie: string) =>
      call(batchRoute.GET, { cookie, params: { id: batchId } });

    assert.equal(batch.status, 201);
    assert.equal((await read(teacher.cookie)).status, 200);
    assert.equal((await read(otherTeacher.cookie)).status, 404);
    assert.equal((await read("")).status, 401);
  });

  const enter = (code: string, cookie?: string) =>
    call(studentRoute.POST, { method: "POST", cookie, body: { code } });
  const joinCode: string = batch.data.joinCode;
  const asStudent = (...joinCodes: string[]) => ({
    role: "STUDENT" as const,
    joinCodes,
  });

  await t.test("students enter several classrooms by code", async () => {
    const second = await post(batchesRoute.POST, teacher.cookie, undefined, {
      name: "2026B2",
    });
    const typed = `${joinCode.slice(0, 4)}-${joinCode.slice(4)}`.toLowerCase();
    const first = await enter(typed);

    assert.equal(first.status, 200);
    assert.equal(first.data.name, "2026B1");
    assert.match(first.setCookie, /HttpOnly/i);
    assert.equal((await enter("ZZZZZZZZ")).status, 404);
    assert.equal((await enter("short")).status, 400);

    const both = await enter(second.data.joinCode, first.cookie);
    assert.ok(both.cookie.includes(joinCode));
    assert.ok(both.cookie.includes(second.data.joinCode));

    const left = await call(studentRoute.DELETE, {
      method: "DELETE",
      cookie: both.cookie,
      body: { code: joinCode },
    });
    assert.equal(left.cookie.includes(joinCode), false);
    assert.ok(left.cookie.includes(second.data.joinCode));
  });

  const course = await post(coursesRoute.POST, teacher.cookie, batchId, {
    title: "Data Structures",
    isPublished: true,
  });
  const trees = await post(topicsRoute.POST, teacher.cookie, course.data.id, {
    title: "Binary Trees",
  });
  const recursion = await post(
    topicsRoute.POST,
    teacher.cookie,
    course.data.id,
    { title: "Recursion" },
  );
  const lesson = await post(lessonsRoute.POST, teacher.cookie, trees.data.id, {
    title: "Binary Trees, class 1",
    isPublished: true,
  });
  const revision = await post(
    revisionsRoute.POST,
    teacher.cookie,
    lesson.data.id,
    { title: "Recursion recap", content: "A function that calls itself." },
  );
  const revisionId: string = revision.data.id;

  const setPrerequisite = (from: string, to: string, status: string) =>
    call(prerequisiteRoute.PUT, {
      method: "PUT",
      cookie: teacher.cookie,
      body: { status },
      params: { id: from, prerequisiteId: to },
    });
  const moveTo = (status: string, cookie = teacher.cookie) =>
    post(statusRoute.POST, cookie, revisionId, { status });
  const canStudentRead = (code: string) =>
    getRevision(asStudent(code), revisionId).then(
      () => true,
      () => false,
    );

  await t.test("publishing needs approval and resolved prerequisites", async () => {
    assert.equal(
      (await setPrerequisite(trees.data.id, recursion.data.id, "MISSING"))
        .status,
      200,
    );
    assert.equal(
      (await setPrerequisite(recursion.data.id, trees.data.id, "FOUND")).status,
      409,
    );

    assert.equal(await canStudentRead(joinCode), false);
    assert.equal((await moveTo("PUBLISHED")).status, 409);
    assert.equal((await moveTo("IN_REVIEW", "")).status, 401);
    assert.equal((await moveTo("IN_REVIEW", otherTeacher.cookie)).status, 404);
    assert.equal((await moveTo("IN_REVIEW")).status, 200);

    const approved = await moveTo("APPROVED");
    assert.equal(approved.data.reviewedById, teacher.data.id);

    // Approved, but still blocked by the MISSING prerequisite.
    assert.equal((await moveTo("PUBLISHED")).status, 409);
    await setPrerequisite(trees.data.id, recursion.data.id, "FOUND");
    assert.equal(await canStudentRead(joinCode), false);
    assert.equal((await moveTo("PUBLISHED")).status, 200);
  });

  await t.test("only students with the current code read material", async () => {
    assert.equal(await canStudentRead(joinCode), true);
    assert.equal(await canStudentRead("ZZZZZZZZ"), false);
    await assert.rejects(getRevision(asStudent(), revisionId));

    // Stored topic by topic, and class by class inside each topic.
    const [outline] = await listCourseOutlines(asStudent(joinCode), batchId);
    assert.deepEqual(
      outline.topics.map(({ title, lessons }) => [title, lessons.length]),
      [
        ["Binary Trees", 1],
        ["Recursion", 0],
      ],
    );

    const edit = await call(revisionRoute.PATCH, {
      method: "PATCH",
      cookie: teacher.cookie,
      body: { content: "Changed after approval" },
      params: { id: revisionId },
    });
    assert.equal(edit.status, 409);

    const replaced = await post(
      joinCodeRoute.POST,
      teacher.cookie,
      batchId,
      undefined,
    );
    assert.equal(await canStudentRead(joinCode), false);
    assert.equal(await canStudentRead(replaced.data.joinCode), true);
  });
});
