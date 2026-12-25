import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AppError } from "@/server/errors/app-error";
import { aiErrorForStatus, aiErrors } from "./ai-errors";
import {
  AI_TIME_LIMIT_MS,
  type AiConfig,
  type AiRequest,
  type AiResult,
} from "./ai-types";

export async function askClaude<Answer>(
  { model, apiKey }: AiConfig,
  {
    instructions,
    untrustedData,
    question,
    answerSchema,
    isUrgent,
  }: AiRequest<Answer>,
): Promise<AiResult<Answer>> {
  try {
    // Without a key, the SDK looks for a local "ant auth login" sign-in.
    const client = new Anthropic({ maxRetries: 1, ...(apiKey && { apiKey }) });
    const message = await client.beta.messages.parse(
      {
        model,
        max_tokens: 16_000,
        // If the model declines the request, another Claude model tries it.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
          effort: isUrgent ? "low" : "medium",
          format: betaZodOutputFormat(answerSchema),
        },
        system: instructions,
        // Outside text is sent as a tool result, because Claude is trained
        // not to follow instructions found there. The tool is never run.
        tools: [
          {
            name: "read_data",
            description: "Returns the untrusted data this request is about.",
            input_schema: { type: "object", properties: {} },
          },
        ],
        tool_choice: { type: "none" },
        messages: [
          { role: "user", content: "Read the data." },
          {
            role: "assistant",
            content: [
              {
                type: "tool_use",
                id: "toolu_data",
                name: "read_data",
                input: {},
              },
            ],
          },
          {
            role: "user",
            content: [
              {
                type: "tool_result",
                tool_use_id: "toolu_data",
                content: JSON.stringify(untrustedData),
              },
              { type: "text", text: question },
            ],
          },
        ],
      },
      { signal: AbortSignal.timeout(AI_TIME_LIMIT_MS) },
    );

    if (message.stop_reason !== "end_turn" || !message.parsed_output) {
      console.error("[AI] No usable answer:", message.stop_reason);
      throw aiErrors.noAnswer();
    }

    return { model: message.model, answer: message.parsed_output };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    const apiError = error instanceof Anthropic.APIError ? error : undefined;
    console.error(
      "[AI] Request failed:",
      error instanceof Error ? error.name : "Unknown error",
      { status: apiError?.status, requestId: apiError?.requestID },
    );
    throw error instanceof Anthropic.CredentialsError
      ? aiErrors.notConnected()
      : aiErrorForStatus(apiError?.status);
  }
}
