import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import type { AiPlatformKind } from "@/generated/prisma/enums";
import { publicFetch } from "@/lib/public-fetch";

/** All that is needed to talk to a platform. Stays on the server. */
export type Connection = {
  kind: AiPlatformKind;
  key: string;
  /** Empty when the platform is at its usual address. */
  baseUrl: string | null;
};

const openAiUrl = "https://api.openai.com/v1";
const googleUrl = "https://generativelanguage.googleapis.com/v1beta";
const anthropicUrl = "https://api.anthropic.com/v1";

/**
 * The one place that knows how platforms differ. A platform with a format of
 * its own needs one more case here and in listRequest, and nothing else.
 */
export function createModel(
  { kind, key, baseUrl }: Connection,
  modelId: string,
): LanguageModel {
  switch (kind) {
    case "GOOGLE":
      return createGoogle({ apiKey: key, baseURL: googleUrl })(modelId);
    case "OPENAI":
      return createOpenAI({ apiKey: key, baseURL: baseUrl ?? openAiUrl })(modelId);
    case "ANTHROPIC":
      return createAnthropic({ apiKey: key, baseURL: anthropicUrl })(modelId);
    case "OPENAI_COMPATIBLE":
      return createOpenAICompatible({
        name: "compatible",
        apiKey: key,
        baseURL: baseUrl ?? "",
        supportsStructuredOutputs: true,
        fetch: publicFetch,
      })(modelId);
  }
}

/** How to ask a platform which models a key can use. */
export function listRequest({ kind, key, baseUrl }: Connection): {
  url: string;
  headers: Record<string, string>;
  fetch: typeof fetch;
} {
  const bearer = { Authorization: `Bearer ${key}` };
  switch (kind) {
    case "GOOGLE":
      return {
        url: `${googleUrl}/models?pageSize=1000`,
        headers: { "x-goog-api-key": key },
        fetch,
      };
    case "OPENAI":
      return { url: `${baseUrl ?? openAiUrl}/models`, headers: bearer, fetch };
    case "ANTHROPIC":
      return {
        url: `${anthropicUrl}/models?limit=1000`,
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
        fetch,
      };
    case "OPENAI_COMPATIBLE":
      return { url: `${baseUrl}/models`, headers: bearer, fetch: publicFetch };
  }
}
