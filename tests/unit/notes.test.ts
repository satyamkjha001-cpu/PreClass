import assert from "node:assert/strict";
import { test } from "node:test";
import { formatNotes } from "@/modules/revisions/notes-ai";

const section = (prerequisiteNumber: number, explanation: string) => ({
  prerequisiteNumber,
  explanation,
  example: "fact(3) = 6",
});

test("notes follow the course and skip unknown prerequisites", () => {
  const notes = formatNotes(
    {
      title: " Before trees ",
      sections: [section(9, "Invented"), section(2, "Links"), section(1, "Calls")],
      questions: [
        { question: "What stops recursion?", answer: "The base case" },
        { question: "No answer?", answer: " " },
      ],
    },
    ["Recursion", "Pointers"],
  );

  assert.deepEqual(notes, {
    title: "Before trees",
    content: [
      "1. Recursion\n\nCalls",
      "Example:\nfact(3) = 6",
      "2. Pointers\n\nLinks",
      "Example:\nfact(3) = 6",
      "Check yourself\n\n1. What stops recursion?",
      "Answers\n\n1. The base case",
    ].join("\n\n"),
  });
});

test("notes without a real prerequisite are refused", () => {
  assert.equal(
    formatNotes({ title: "x", sections: [section(5, "?")], questions: [] }, [
      "Recursion",
    ]),
    null,
  );
});
