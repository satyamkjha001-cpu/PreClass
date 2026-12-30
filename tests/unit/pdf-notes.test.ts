import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNotes } from "@/modules/revisions/notes-blocks";
import { formatPdfNotes } from "@/modules/revisions/pdf-notes-ai";

test("PDF notes are written with headings, lists and code", () => {
  const content = formatPdfNotes(
    {
      introduction: "About trees",
      sections: [
        {
          heading: "Leaves",
          explanation: "First.\n\nSecond.",
          keyPoints: ["No\nchildren", " "],
          example: "Node 7",
          codeLines: ["```", "if (x)", "  - 1", "```"],
          pages: [2, 9, 2, 1],
        },
        {
          heading: " ",
          explanation: "No heading",
          keyPoints: [],
          example: null,
          codeLines: [],
          pages: [],
        },
      ],
      commonMistakes: [],
      questions: [{ question: "What is a leaf?", answer: "No children" }],
    },
    2,
  );

  assert.deepEqual(parseNotes(content ?? ""), [
    { type: "text", text: "About trees" },
    { type: "heading", text: "1. Leaves" },
    { type: "text", text: "First." },
    { type: "text", text: "Second." },
    { type: "subheading", text: "Example" },
    { type: "text", text: "Node 7" },
    { type: "code", text: "if (x)\n  - 1" },
    { type: "subheading", text: "Remember" },
    { type: "list", items: ["No children"] },
    { type: "text", text: "PDF page: 1, 2" },
    { type: "heading", text: "Practice questions" },
    { type: "text", text: "1. What is a leaf?" },
    { type: "heading", text: "Answers" },
    { type: "text", text: "1. No children" },
  ]);
});

test("notes without sections are refused", () => {
  assert.equal(
    formatPdfNotes(
      { introduction: "Hi", sections: [], commonMistakes: [], questions: [] },
      1,
    ),
    null,
  );
});

test("other text and unfinished code are shown as written", () => {
  assert.deepEqual(parseNotes("a - b\n#1 <b>\n```\nx = 1"), [
    { type: "text", text: "a - b\n#1 <b>" },
    { type: "code", text: "x = 1" },
  ]);
});
