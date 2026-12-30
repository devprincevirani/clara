import { describe, expect, it } from "vitest";
import { lineWidths } from "@/features/staff/unknown/line-widths";

describe("the width of a word in one line, two lines and so on", () => {
  it("gets smaller until every part has its own line", () => {
    const [one, two, three, four] = lineWidths("Glucose-fructose syrup");
    expect(one).toBeGreaterThan(two!);
    expect(two).toBeGreaterThan(three!);
    expect(four).toBe(three);
  });

  it("never breaks one word", () => {
    expect(new Set(lineWidths("Vanillin")).size).toBe(1);
  });

  it("gives a wide letter more room than a narrow one", () => {
    expect(lineWidths("Mmm")[0]).toBeGreaterThan(lineWidths("Ill")[0]!);
  });
});
