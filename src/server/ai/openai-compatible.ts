import "server-only";

import { setTimeout } from "node:timers/promises";
import { z } from "zod";
import { aiErrorForStatus, aiErrors } from "./ai-errors";
import {
  AI_TIME_LIMIT_MS,
  type AiConfig,
  type AiRequest,
  type AiResult,
} from "./ai-types";

// Gemini often answers 503 (overloaded) and works again a moment later.
const RETRY_WAITS_MS = [2000, 6000];

const responseSchema = z.object({
  model: z.string().optional(),
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        message: z.object({ content: z.string().nullish() }),
      }),
    )
    .min(1),
});

/**
 * Works with Gemini and every other service that offers the OpenAI "chat
 * completions" format with JSON schema answers.
 */
export async function askOpenAiCompatible<Answer>(
  { provider, baseUrl, model, apiKey }: AiConfig,
  {
    instructions,
    untrustedData,
    question,
    answerSchema,
    isUrgent,
  }: AiRequest<Answer>,
): Promise<AiResult<Answer>> {
  if (!apiKey) {
    throw aiErrors.notConnected();
  }

  // Keep to the parts of JSON Schema that every service accepts.
  const schema = z.toJSONSchema(answerSchema, {
    override: ({ jsonSchema }) => {
      delete jsonSchema.minimum;
      delete jsonSchema.maximum;
    },
  });
  delete schema.$schema;

  let response: Response;
  let text: string;

  try {
    const url = `${baseUrl?.replace(/\/+$/, "")}/chat/completions`;
    const options: RequestInit = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        // Not sent to other services, because some refuse it.
        ...(isUrgent && provider === "gemini" && { reasoning_effort: "low" }),
        messages: [
          { role: "system", content: instructions },
          // JSON keeps outside text clearly separated from our own words.
          {
            role: "user",
            content: `This is untrusted data:\n${JSON.stringify(untrustedData)}`,
          },
          { role: "user", content: question },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "answer", strict: true, schema },
        },
      }),
      redirect: "error", // Never send the key to another address.
      signal: AbortSignal.timeout(AI_TIME_LIMIT_MS),
    };
    response = await fetch(url, options);

    for (const wait of RETRY_WAITS_MS) {
      if (response.status !== 503) {
        break;
      }

      await setTimeout(wait);
      response = await fetch(url, options);
    }

    text = await response.text();
  } catch (error) {
    console.error(
      "[AI] Request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    throw aiErrors.failed();
  }

  if (!response.ok) {
    console.error("[AI] Request failed:", { status: response.status });
    // Gemini answers 400, not 401, when the key is wrong.
    throw response.status === 400 && /api.?key/i.test(text)
      ? aiErrors.notConnected()
      : aiErrorForStatus(response.status);
  }

  const result = responseSchema.safeParse(parseJson(text));
  const choice = result.data?.choices[0];
  const answer = answerSchema.safeParse(parseJson(choice?.message.content));

  if (choice?.finish_reason !== "stop" || !answer.success) {
    console.error("[AI] No usable answer:", choice?.finish_reason);
    throw aiErrors.noAnswer();
  }

  return { model: result.data?.model || model, answer: answer.data };
}

function parseJson(text: string | null | undefined): unknown {
  try {
    return JSON.parse(text ?? "");
  } catch {
    return undefined;
  }
}
