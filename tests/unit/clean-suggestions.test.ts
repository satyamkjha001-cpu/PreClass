import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanSuggestions } from "@/modules/suggestions/clean-suggestions";
import type { AiSuggestion } from "@/modules/suggestions/prerequisite-ai";

const context = {
  topicId: "trees",
  courseTopics: [
    { id: "recursion", title: "Recursion" },
    { id: "graphs", title: "Graphs" },
    { id: "arrays", title: "Arrays" },
  ],
  links: [
    { topicId: "graphs", prerequisiteTopicId: "trees" }, // Graphs need Trees
    { topicId: "trees", prerequisiteTopicId: "arrays" }, // Already linked
  ],
  excludedTitles: ["Big O"],
  pageNumbers: [1, 2, 4],
};
const suggest = (changes: Partial<AiSuggestion>): AiSuggestion => ({
  title: "Recursion",
  reason: "Used for traversal",
  pages: [1],
  match: "FOUND",
  topicNumber: 1,
  ...changes,
});
const clean = (...suggestions: AiSuggestion[]) =>
  cleanSuggestions(suggestions, context);

test("a good suggestion points to the real topic and pages", () => {
  assert.deepEqual(clean(suggest({ pages: [4, 99, 1, 4] })), [
    {
      title: "Recursion",
      explanation: "Used for traversal",
      pageNumbers: [1, 4],
      match: "FOUND",
      matchedTopicId: "recursion",
    },
  ]);
});

test("suggestions that cannot be right are dropped", () => {
  assert.deepEqual(clean(suggest({ pages: [3, 99] })), []); // No such text
  assert.deepEqual(clean(suggest({ title: "Graphs", topicNumber: 2 })), []);
  assert.deepEqual(clean(suggest({ title: "Arrays", topicNumber: 3 })), []);
  assert.deepEqual(clean(suggest({ title: " big o ", topicNumber: null })), []);
  assert.equal(clean(suggest({}), suggest({ title: "Recursive calls" })).length, 1);
});

test("a wrong match is corrected", () => {
  const [unknownTopic] = clean(suggest({ title: "Pointers", topicNumber: 50 }));
  assert.equal(unknownTopic.match, "MISSING");
  assert.equal(unknownTopic.matchedTopicId, null);

  const [sameName] = clean(
    suggest({ title: "recursion", match: "MISSING", topicNumber: null }),
  );
  assert.equal(sameName.match, "FOUND");
  assert.equal(sameName.matchedTopicId, "recursion");
});
