import { z } from "zod";

/** The parts every AI summary has. Teachers can edit all of them. */
export const summarySchema = z.strictObject({
  overview: z
    .string()
    .trim()
    .min(1, "Write an overview")
    .max(2000, "Use at most 2000 characters"),
  keyPoints: z
    .array(
      z.strictObject({
        text: z.string().trim().min(1).max(500, "Shorten the long key point"),
        page: z.number().int().min(1).nullable(),
      }),
    )
    .max(15, "Use at most 15 key points"),
  terms: z
    .array(
      z.strictObject({
        term: z.string().trim().min(1).max(100, "Shorten the long word"),
        meaning: z
          .string()
          .trim()
          .min(1, "Write each word as: word = meaning")
          .max(500, "Shorten the long meaning"),
      }),
    )
    .max(15, "Use at most 15 words"),
});

export type PdfSummary = z.infer<typeof summarySchema>;

const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

// The edit form shows lists as text with one item on each line.

export const keyPointsToText = (points: PdfSummary["keyPoints"]) =>
  points
    .map(({ text, page }) => (page ? `${text} [page ${page}]` : text))
    .join("\n");

export const textToKeyPoints = (text: string): PdfSummary["keyPoints"] =>
  toLines(text).map((line) => {
    const match = line.match(/^(.+?)\s*\[page (\d{1,4})\]$/i);

    return match
      ? { text: match[1], page: Number(match[2]) || null }
      : { text: line, page: null };
  });

export const termsToText = (terms: PdfSummary["terms"]) =>
  terms.map(({ term, meaning }) => `${term} = ${meaning}`).join("\n");

export const textToTerms = (text: string): PdfSummary["terms"] =>
  toLines(text).map((line) => {
    const [term, ...meaning] = line.split("=");

    return { term: term.trim(), meaning: meaning.join("=").trim() };
  });
