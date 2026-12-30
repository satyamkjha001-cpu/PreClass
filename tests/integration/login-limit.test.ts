/** Skipped unless TEST_DATABASE_URL is set. See src/README.md. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { send } from "../helpers/send";

const databaseUrl = process.env.TEST_DATABASE_URL;
const TEACHER_CODE = "integration-teacher-code";
const PASSWORD = "password-123";

test("login limit", { skip: !databaseUrl }, async (t) => {
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET = "integration-test-secret-integration-test";
  process.env.TEACHER_INVITE_CODE = TEACHER_CODE;

  const { prisma } = await import("@/server/db/prisma");
  const { rateLimitKey } = await import("@/server/security/rate-limit");
  const { POST: registerRoute } = await import("@/app/api/auth/register/route");
  const { POST: loginRoute } = await import("@/app/api/auth/login/route");
  after(() => prisma.$disconnect());

  const signUp = async () => {
    const email = `limit-${randomUUID()}@example.com`;
    const { status } = await send(registerRoute, {
      method: "POST",
      body: {
        name: "Teacher",
        email,
        password: PASSWORD,
        teacherInviteCode: TEACHER_CODE,
      },
    });
    assert.equal(status, 201);

    return email;
  };
  const login = async (email: string, password: string) =>
    (await send(loginRoute, { method: "POST", body: { email, password } }))
      .status;
  const repeat = (count: number, email: string) =>
    Promise.all(Array.from({ length: count }, () => login(email, "wrong")));
  const count = (statuses: number[], status: number) =>
    statuses.filter((other) => other === status).length;

  await t.test("simultaneous guesses cannot pass the limit", async () => {
    const email = await signUp();
    const statuses = await repeat(15, email);

    assert.equal(count(statuses, 401), 10);
    assert.equal(count(statuses, 429), 5);
    assert.equal(await login(email, PASSWORD), 429);
    assert.equal(await login(email.toUpperCase(), PASSWORD), 429);
    assert.equal(await login(await signUp(), PASSWORD), 200);

    await prisma.rateLimit.update({
      where: { keyHash: rateLimitKey("login", email) },
      data: { resetsAt: new Date(Date.now() - 1000) },
    });
    assert.equal(await login(email, PASSWORD), 200);
  });

  await t.test("a correct password resets the count", async () => {
    const email = await signUp();

    await repeat(9, email);
    assert.equal(await login(email, PASSWORD), 200);
    assert.equal(count(await repeat(10, email), 401), 10);
  });

  await t.test("unknown emails are limited in the same way", async () => {
    const statuses = await repeat(11, `nobody-${randomUUID()}@example.com`);

    assert.equal(count(statuses, 401), 10);
    assert.equal(count(statuses, 429), 1);
  });
});
