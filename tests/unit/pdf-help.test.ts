import assert from "node:assert/strict";
import { test } from "node:test";
import { suggestPdfTitle } from "@/modules/documents/pdf-title";
import {
  keyPointsToText,
  termsToText,
  textToKeyPoints,
  textToTerms,
} from "@/modules/documents/summary";
import { cleanSummary } from "@/modules/documents/summary-ai";
import { DSA_OUTLINE, isDsaCourse } from "@/modules/topics/dsa-outline";

test("file names become readable titles", () => {
  const suggest = (name: string, used?: string[]) =>
    suggestPdfTitle(name, "Trees", used);

  assert.equal(suggest("binary_trees-final (1).pdf"), "Binary trees");
  assert.equal(suggest("AVL.Rotations.PDF"), "AVL Rotations");
  assert.equal(suggest("lecture 3.pdf"), "Trees: Lecture 3");
  assert.equal(suggest("scan0012.pdf"), "Trees notes");
  assert.equal(suggest("वृक्ष.pdf"), "वृक्ष");
  assert.equal(suggest("Heaps.pdf", ["heaps", "Heaps 2"]), "Heaps 3");
  assert.ok(suggest(`${"long name ".repeat(40)}.pdf`).length <= 150);
});

test("a summary survives the edit form", () => {
  const keyPoints = [
    { text: "A leaf has no children", page: 3 },
    { text: "Arrays use a[i]", page: null },
  ];
  const terms = [{ term: "Leaf", meaning: "degree = 0" }];

  assert.deepEqual(textToKeyPoints(keyPointsToText(keyPoints)), keyPoints);
  assert.deepEqual(textToTerms(termsToText(terms)), terms);
});

test("pages that do not exist are removed from a summary", () => {
  const summary = cleanSummary(
    {
      overview: " Trees ",
      keyPoints: [
        { text: "Real", page: 2 },
        { text: "Invented", page: 9 },
        { text: " ", page: 1 },
      ],
      terms: [{ term: "Leaf", meaning: "" }],
    },
    2,
  );

  assert.deepEqual(summary, {
    overview: "Trees",
    keyPoints: [
      { text: "Real", page: 2 },
      { text: "Invented", page: null },
    ],
    terms: [],
  });
});

test("the DSA outline only builds on earlier topics", () => {
  const seen = new Set<string>();

  for (const { title, prerequisites = [] } of DSA_OUTLINE) {
    assert.ok(!seen.has(title), title);
    assert.ok(prerequisites.every((name) => seen.has(name)), title);
    seen.add(title);
  }

  assert.ok(isDsaCourse("DSA with Java"));
  assert.ok(isDsaCourse("Data Structures and Algorithms"));
  assert.ok(!isDsaCourse("Operating Systems"));
});
