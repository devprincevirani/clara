import { knownPrices, type Price } from "@/config/model-prices";
import type { AiPlatformKind } from "@/generated/prisma/enums";

export type PricedModel = {
  modelId: string;
  inputPrice: number | null;
  outputPrice: number | null;
  platform: { kind: AiPlatformKind; baseUrl: string | null };
};

/** The official price that we looked up, or null when we have not. */
export function knownPrice({ modelId, platform }: PricedModel) {
  const at = platform.baseUrl ? new URL(platform.baseUrl).hostname : platform.kind;
  return knownPrices.find((price) => price.at === at && price.model === modelId) ?? null;
}

/** What the admin typed counts first. Null when nobody knows the price. */
export function priceOf(model: PricedModel): Price | null {
  const { inputPrice: input, outputPrice: output } = model;
  return input !== null && output !== null ? { input, output } : knownPrice(model);
}

type Tokens = { inputTokens: number | null; outputTokens: number | null };

/** US dollars. Null when the price or the number of tokens is not known. */
export function costOf({ inputTokens, outputTokens }: Tokens, price: Price | null) {
  if (!price || inputTokens === null || outputTokens === null) return null;
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
