import type { AiPlatformKind } from "@/generated/prisma/enums";

type PlatformInfo = {
  /** Shown as the choice and filled in as the name. Empty for "another". */
  name: string;
  /** Where the admin creates a key. */
  keyPage?: string;
  /** Shown as a first idea. The admin may use any other model. */
  suggestedModel?: string;
  /** What the company says about the data it gets. The privacy page links to it. */
  dataPage?: string;
};

/** The kinds of AI platform that an admin can add. */
export const aiPlatforms: Record<AiPlatformKind, PlatformInfo> = {
  GOOGLE: {
    name: "Google Gemini",
    keyPage: "https://aistudio.google.com/apikey",
    suggestedModel: "gemini-3.5-flash-lite",
    dataPage: "https://aistudio.google.com/docs/terms",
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

/** Companies that an admin adds by their web address. Shoppers see the name. */
export const knownHosts: Record<string, Pick<PlatformInfo, "name" | "dataPage">> = {
  "api.groq.com": { name: "Groq", dataPage: "https://console.groq.com/docs/your-data" },
};
