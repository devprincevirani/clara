import { describe, expect, it } from "vitest";
import { compareLines, compareWords } from "@/lib/compare";

describe("compareWords", () => {
  it("finds nothing when only spaces, commas and capitals differ", () => {
    expect(compareWords("Sugar, Milk solids.", "sugar  milk SOLIDS")).toEqual([
      { text: "sugar milk SOLIDS", kind: "same" },
    ]);
  });

  it("says what is missing and what was added, in their places", () => {
    expect(compareWords("Sugar, Milk solids, INS 322", "Sugar (sweet), INS 332")).toEqual([
      { text: "Sugar", kind: "same" },
      { text: "Milk solids,", kind: "missing" },
      { text: "(sweet),", kind: "added" },
      { text: "INS", kind: "same" },
      { text: "322", kind: "missing" },
      { text: "332", kind: "added" },
    ]);
  });

  it("keeps words of other languages and signs without letters apart", () => {
    expect(compareWords("चीनी [?]", "नमक [?]").map(({ kind }) => kind)).toEqual([
      "missing",
      "added",
      "same",
    ]);
  });

  it("works with an empty text", () => {
    expect(compareWords("", "")).toEqual([]);
    expect(compareWords("Sugar", "")).toEqual([{ text: "Sugar", kind: "missing" }]);
  });
});

it("compares a prompt line by line", () => {
  expect(compareLines("One\n\n- Two\n- Three", "One\n- Two\n- Four")).toEqual([
    { text: "- Three", kind: "missing" },
    { text: "- Four", kind: "added" },
  ]);
});
