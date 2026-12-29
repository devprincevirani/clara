import { describe, expect, it } from "vitest";
import { normalizeName } from "@/features/ingredients/normalize";

describe("normalizeName", () => {
  it.each([
    ["  Soya-Lecithin ", "soya lecithin"],
    ["Refined Wheat Flour (Maida)", "refined wheat flour maida"],
    ["CITRIC   ACID.", "citric acid"],
    ["Purée", "puree"],
    ["***", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(normalizeName(input)).toBe(expected);
  });

  it("keeps Hindi and Gujarati vowel signs", () => {
    expect(normalizeName("चीनी")).toBe("चीनी");
    expect(normalizeName("ખાંડ")).toBe("ખાંડ");
  });

  it("gives the same result when used twice", () => {
    const once = normalizeName("Emulsifier (INS 322(i))");
    expect(normalizeName(once)).toBe(once);
  });
});
