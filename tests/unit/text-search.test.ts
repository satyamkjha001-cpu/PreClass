import assert from "node:assert/strict";
import { test } from "node:test";
import { findPages, findSimilar, normalizeText } from "@/lib/text-search";

const similar = (text: string, items: string[]) =>
  findSimilar(text, items, (item) => item, { min: 0.5, limit: 3 });

test("the same question in another style has the same key", () => {
  assert.equal(normalizeText("  What is  RECURSION?? "), "what is recursion");
  assert.notEqual(normalizeText("What is C?"), normalizeText("What is C++?"));
  assert.equal(normalizeText("रिकर्शन क्या है?"), "रिकर्शन क्या है");
  assert.equal(normalizeText("?!"), "");
});

test("similar questions are found, unrelated ones are not", () => {
  const saved = [
    "What is recursion?",
    "How do you traverse binary trees?",
    "What is a stack?",
  ];

  assert.deepEqual(similar("explain recursive", saved), [saved[0]]);
  assert.deepEqual(similar("binary tree traversal", saved), [saved[1]]);
  assert.deepEqual(similar("What is a queue?", saved), []);
  assert.deepEqual(similar("what is it", saved), []);
});

test("only pages about the question are picked, best first", () => {
  const pages = [
    { text: "Binary tree introduction" },
    { text: "Tree height and tree depth" },
    { text: "Exam dates" },
  ];

  assert.deepEqual(findPages("What is the height of a tree?", pages, 2), [
    pages[1],
    pages[0],
  ]);
  assert.deepEqual(findPages("What is hashing?", pages, 2), []);
});
