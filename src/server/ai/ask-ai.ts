import "server-only";

import { getEnv } from "@/server/config/env";
import type { AiConfig, AiRequest } from "./ai-types";
import { askClaude } from "./claude";
import { askOpenAiCompatible } from "./openai-compatible";

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_MODELS = { gemini: "gemini-helium", claude: "claude-opus-5-6" };

function getAiConfig(): AiConfig {
  const env = getEnv();
  const provider = env.AI_PROVIDER;

  return {
    provider,
    apiKey: env.AI_API_KEY,
    baseUrl:
      env.AI_BASE_URL ?? (provider === "gemini" ? GEMINI_URL : undefined),
    // env.ts makes sure AI_MODEL is set for "other".
    model:
      env.AI_MODEL ?? (provider === "other" ? "" : DEFAULT_MODELS[provider]),
  };
}

/** Sends one request to the AI service chosen in .env. */
export function askAi<Answer>(request: AiRequest<Answer>) {
  const config = getAiConfig();

  return config.provider === "claude"
    ? askClaude(config, request)
    : askOpenAiCompatible(config, request);
}
