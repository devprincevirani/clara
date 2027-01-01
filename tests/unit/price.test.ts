import { expect, it } from "vitest";
import { costOf, priceOf } from "@/features/ai/price";
import { dayOf, lastDays } from "@/lib/day";

const gemini = {
  modelId: "gemini-3.5-flash-lite",
  inputPrice: null,
  outputPrice: null,
  platform: { kind: "GOOGLE" as const, baseUrl: null },
};

it("adds up the price of what goes in and what comes out", () => {
  const price = priceOf(gemini);
  expect(price).toMatchObject({ input: 0.3, output: 2.5 });
  expect(costOf({ inputTokens: 1306, outputTokens: 118 }, price)).toBeCloseTo(0.000687, 6);
});

it("knows a price only at the platform where we read it", () => {
  const groq = {
    ...gemini,
    modelId: "qwen/qwen3.8-27b",
    platform: { kind: "OPENAI_COMPATIBLE" as const, baseUrl: "https://api.groq.com/openai/v1" },
  };
  expect(priceOf(groq)).toMatchObject({ input: 0.8, output: 4 });
  const other = { kind: "OPENAI_COMPATIBLE" as const, baseUrl: "https://ai.example/v1" };
  expect(priceOf({ ...groq, platform: other })).toBeNull();
});

it("does not make up a cost", () => {
  expect(costOf({ inputTokens: 1, outputTokens: 1 }, null)).toBeNull();
  expect(costOf({ inputTokens: null, outputTokens: 1 }, { input: 1, output: 1 })).toBeNull();
});

it("knows the day in India", () => {
  expect(dayOf(new Date("2026-12-31T18:29:00Z"))).toBe("2026-12-31");
  expect(dayOf(new Date("2026-12-31T18:30:00Z"))).toBe("2027-01-01");
  expect(lastDays(3, new Date("2027-01-01T12:00:00Z"))).toEqual([
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
  ]);
});
