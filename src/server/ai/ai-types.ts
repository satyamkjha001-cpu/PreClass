import type { z } from "zod";

export type AiConfig = {
  provider: "gemini" | "claude" | "other";
  model: string;
  apiKey?: string;
  /** Not set for Claude: its SDK knows the address. */
  baseUrl?: string;
};

export type AiRequest<Answer> = {
  /** What the AI must do. Never put uploaded text in here. */
  instructions: string;
  /** Text from outside, such as a PDF. It is sent as data, not as orders. */
  untrustedData: unknown;
  /** Our own question, sent after the data. */
  question: string;
  /** The exact shape of the answer. */
  answerSchema: z.ZodType<Answer>;
  /** Think less, because someone is waiting for the answer. */
  isUrgent?: boolean;
};

export type AiResult<Answer> = { model: string; answer: Answer };

// Every request can cost money, so the same one cannot be repeated right away.
export const AI_WAIT_MINUTES = 5;
// Far above a normal 300-page lecture. Longer text is refused, never cut.
export const MAX_AI_TEXT_LENGTH = 1_000_000;
// Covers retries too. Shorter than AI_WAIT_MINUTES.
export const AI_TIME_LIMIT_MS = 4 * 60 * 1000;
