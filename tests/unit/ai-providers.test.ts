import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { z } from "zod";
import type { AiConfig } from "@/server/ai/ai-types";
import { askClaude } from "@/server/ai/claude";
import { askOpenAiCompatible } from "@/server/ai/openai-compatible";
import {
  aiError,
  chatAnswer,
  claudeAnswer,
  startFakeAi,
} from "../helpers/fake-ai";

let ai: Awaited<ReturnType<typeof startFakeAi>>;
const request = {
  instructions: "Our rules",
  untrustedData: { text: "From the PDF" },
  question: "Our question",
  answerSchema: z.object({ page: z.number().int().nullable() }),
};
const other = (): AiConfig => ({
  provider: "other",
  model: "test-model",
  apiKey: "test-key",
  baseUrl: `${ai.url}/v1/`,
});
const claude: AiConfig = {
  provider: "claude",
  model: "claude-opus-5-6",
  apiKey: "test-key",
};

before(async () => {
  ai = await startFakeAi();
  process.env.ANTHROPIC_BASE_URL = ai.url;
});
after(() => ai.stop());
beforeEach((t) => {
  // Expected failures are logged.
  if ("mock" in t) t.mock.method(console, "error", () => {});
});

test("Gemini and other services get a standard request", async () => {
  ai.reply = chatAnswer({ page: 2 });
  const { answer } = await askOpenAiCompatible(other(), request);
  const body = JSON.parse(ai.requests.at(-1)!);

  assert.deepEqual(answer, { page: 2 });
  assert.equal(ai.path, "/v1/chat/completions");
  assert.equal(ai.authorization, "Bearer test-key");
  assert.equal(body.model, "test-model");
  assert.deepEqual(body.response_format.json_schema.schema, {
    type: "object",
    properties: { page: { type: ["integer", "null"] } },
    required: ["page"],
    additionalProperties: false,
  });
});

test("problems with the AI service have a clear message", async () => {
  const ask = () => askOpenAiCompatible(other(), request);

  await assert.rejects(
    askOpenAiCompatible({ ...other(), apiKey: undefined }, request),
    /not connected/,
  );
  ai.reply = aiError(400, "API key not valid"); // How Gemini reports it
  await assert.rejects(ask(), /not connected/);
  ai.reply = aiError(404);
  await assert.rejects(ask(), /AI_MODEL/);
  ai.reply = aiError(429);
  await assert.rejects(ask(), /limit/);
  ai.reply = aiError(400);
  await assert.rejects(ask(), /could not answer/);
  ai.reply = { body: "not the expected format" };
  await assert.rejects(ask(), /could not finish/);
});

test("Claude gets outside text as a tool result", async () => {
  ai.reply = claudeAnswer({ page: null });
  const { answer, model } = await askClaude(claude, request);
  const { system, tool_choice, messages } = JSON.parse(ai.requests.at(-1)!);
  const [upload, question] = messages.at(-1).content;

  assert.deepEqual(answer, { page: null });
  assert.equal(model, "claude-opus-5-6");
  assert.equal(system, "Our rules");
  assert.deepEqual(tool_choice, { type: "none" });
  assert.equal(upload.type, "tool_result");
  assert.match(upload.content, /From the PDF/);
  assert.equal(question.text, "Our question");
});

test("Claude problems have a clear message", async () => {
  const ask = () => askClaude(claude, request);

  ai.reply = aiError(401);
  await assert.rejects(ask(), /not connected/);
  ai.reply = aiError(429);
  await assert.rejects(ask(), /limit/);
  ai.reply = claudeAnswer({ page: 1 }, "refusal");
  await assert.rejects(ask(), /could not finish/);
  ai.reply = claudeAnswer({ wrong: true });
  await assert.rejects(ask(), /could not answer/);
});
