import type { AiPlatformKind } from "@/generated/prisma/enums";

/** US dollars for a million tokens. */
export type Price = { input: number; output: number };

type KnownPrice = Price & {
  /** The platform: its kind, or its host when the admin typed an address. */
  at: AiPlatformKind | (string & {});
  model: string;
  /** Where the price stands, and the day we read it. */
  source: string;
  readOn: string;
};

/** Filled in on the usage page, so the admin does not have to look them up. */
export const knownPrices: KnownPrice[] = [
  {
    at: "GOOGLE",
    model: "gemini-3.5-flash-lite",
    input: 0.3,
    output: 2.5,
    source: "https://aistudio.google.com/docs/pricing",
    readOn: "2026-12-31",
  },
  {
    at: "api.groq.com",
    model: "qwen/qwen3.8-27b",
    input: 0.8,
    output: 4,
    source: "https://console.groq.com/docs/model/qwen/qwen3.8-27b",
    readOn: "2026-12-31",
  },
];
