import assert from "node:assert/strict";
import { test } from "node:test";
import { registerSchema } from "@/modules/auth/schemas/auth.schema";
import { updateBatchSchema } from "@/modules/batches/schemas/batches.schema";
import { wouldCreateCycle } from "@/modules/topics/prerequisite-graph";
import { canMoveRevision } from "@/modules/revisions/revisions.workflow";

const validUser = {
  name: "Test Student",
  email: "student@example.com",
  password: "long-enough-password",
};

test("registration normalizes the email", () => {
  const result = registerSchema.parse({
    ...validUser,
    email: "  Student@Example.COM ",
  });

  assert.equal(result.email, "student@example.com");
});

test("registration rejects a client-supplied role", () => {
  assert.equal(
    registerSchema.safeParse({ ...validUser, role: "ADMIN" }).success,
    false,
  );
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
