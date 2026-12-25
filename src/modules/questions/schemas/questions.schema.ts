import { z } from "zod";

export const askQuestionSchema = z.strictObject({
  question: z
    .string()
    .trim()
    .min(5, "Write a full question")
    .max(300, "Use at most 300 characters"),
  // true when the student saw similar questions and none of them fit.
  skipSimilar: z.boolean().default(false),
});

/** What a teacher can edit. An edited answer counts as approved. */
export const answerSchema = z.strictObject({
  question: z
    .string()
    .trim()
    .min(5, "Write a full question")
    .max(300, "Use at most 300 characters"),
  shortAnswer: z
    .string()
    .trim()
    .min(1, "Write an answer")
    .max(2000, "Use at most 2000 characters"),
  steps: z.array(z.string().trim().min(1).max(500)).max(10, "Use at most 10 steps"),
  example: z.string().trim().max(3000).nullable(),
  complexity: z.string().trim().max(300).nullable(),
});

export const updateQuestionSchema = z.union([
  z.strictObject({ status: z.enum(["APPROVED", "HIDDEN"]) }),
  answerSchema,
]);

export type AskQuestionInput = z.infer<typeof askQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
