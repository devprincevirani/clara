import type { AiPlatformKind } from "@/generated/prisma/enums";

type PlatformInfo = {
  /** Shown as the choice and filled in as the name. Empty for "another". */
  name: string;
  /** Where the admin creates a key. */
  keyPage?: string;
  /** Shown as a first idea. The admin may use any other model. */
  suggestedModel?: string;
};

/** The kinds of AI platform that an admin can add. */
export const aiPlatforms: Record<AiPlatformKind, PlatformInfo> = {
  GOOGLE: {
    name: "Google Gemini",
    keyPage: "https://aistudio.google.com/apikey",
    suggestedModel: "gemini-3.5-flash-lite",
  },
  OPENAI: {
    name: "OpenAI",
    keyPage: "https://platform.openai.com/api-keys",
  },
  ANTHROPIC: {
    name: "Anthropic",
    keyPage: "https://platform.claude.com/keys/api-keys",
    suggestedModel: "claude-haiku-5-5",
  },
  OPENAI_COMPATIBLE: { name: "" },
};
