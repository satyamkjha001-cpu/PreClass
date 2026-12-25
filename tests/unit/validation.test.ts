import assert from "node:assert/strict";
import { test } from "node:test";
import { registerSchema } from "@/modules/auth/schemas/auth.schema";
import {
  joinCodeSchema,
  updateBatchSchema,
} from "@/modules/batches/schemas/batches.schema";
import { formatJoinCode } from "@/modules/batches/join-code";
import { wouldCreateCycle } from "@/modules/topics/prerequisite-graph";
import { canMoveRevision } from "@/modules/revisions/revisions.workflow";
import { generateJoinCode } from "@/server/security/join-code";

const validUser = {
  name: "Test Teacher",
  email: "teacher@example.com",
  password: "long-enough-password",
  teacherInviteCode: "invite-code",
};

test("registration normalizes the email", () => {
  const result = registerSchema.parse({
    ...validUser,
    email: "  Teacher@Example.COM ",
  });

  assert.equal(result.email, "teacher@example.com");
});

test("registration rejects a client-supplied role", () => {
  assert.equal(
    registerSchema.safeParse({ ...validUser, role: "ADMIN" }).success,
    false,
  );
});

test("only teachers with an invite code can register", () => {
  assert.equal(
    registerSchema.safeParse({ ...validUser, teacherInviteCode: "" }).success,
    false,
  );
});

test("classroom codes are generated and read consistently", () => {
  assert.equal(joinCodeSchema.parse(" k7m2-pq9x "), "K7M2PQ9X");
  assert.equal(joinCodeSchema.safeParse("K7M2-PQ90").success, false);

  for (let i = 0; i < 1000; i++) {
    const code = generateJoinCode();
    assert.equal(joinCodeSchema.parse(formatJoinCode(code)), code);
  }
});

test("an update must change something and does not add other fields", () => {
  assert.equal(updateBatchSchema.safeParse({}).success, false);
  assert.deepEqual(updateBatchSchema.parse({ name: "2026B1" }), {
    name: "2026B1",
  });
});

test("prerequisite loops are detected, shared prerequisites are not", () => {
  const links = [
    { topicId: "trees", prerequisiteTopicId: "recursion" },
    { topicId: "recursion", prerequisiteTopicId: "functions" },
  ];

  const link = (topicId: string, prerequisiteTopicId: string) => ({
    topicId,
    prerequisiteTopicId,
  });

  assert.equal(wouldCreateCycle(links, link("functions", "trees")), true);
  assert.equal(wouldCreateCycle(links, link("trees", "trees")), true);
  assert.equal(wouldCreateCycle(links, link("trees", "functions")), false);
});

test("revision material cannot skip teacher approval", () => {
  assert.equal(canMoveRevision("DRAFT", "PUBLISHED"), false);
  assert.equal(canMoveRevision("IN_REVIEW", "PUBLISHED"), false);
  assert.equal(canMoveRevision("REJECTED", "PUBLISHED"), false);
  assert.equal(canMoveRevision("APPROVED", "PUBLISHED"), true);
});
