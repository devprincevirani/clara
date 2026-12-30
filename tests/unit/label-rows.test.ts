import { describe, expect, it } from "vitest";
import { exampleLabel } from "@/config/example-label";
import { fromRows, isUnclear, needsCheck, toRows } from "@/features/scan/check/label-rows";

describe("rows of a label", () => {
  it("shows one row for each ingredient and each allergen line", () => {
    expect(toRows(exampleLabel)).toEqual({
      ingredients: [
        "Refined wheat flour (maida) (62%)",
        "Sugar",
        "Edible vegetable oil (Palm oil)",
        "Cocoa solids (3%)",
        "Dextrose",
        "Milk solids",
        "Iodised salt",
        "Raising agent [INS 500(ii)]",
        "Emulsifier (Soya lecithin (INS 322))",
        "Flavour enhancer (INS 621)",
        "Colour (INS 150d)",
      ],
      statements: ["Contains wheat, milk, soy", "May contain nuts"],
    });
  });

  it.each([
    exampleLabel,
    "Noodles: Flour, Salt. Tastemaker: Sugar, Onion. Contains wheat.",
    "Sugar, [?], Salt",
    "Sugar\nSalt",
    "Salt",
  ])("comes back unchanged when nothing is corrected: %s", (text) => {
    const rows = toRows(text);
    expect(toRows(fromRows(rows))).toEqual(rows);
  });

  it("does not let a forgotten bracket swallow the next ingredient", () => {
    const text = fromRows({
      ingredients: ["Emulsifier (Soya lecithin", "Milk solids"],
      statements: [],
    });
    expect(toRows(text).ingredients).toEqual(["Emulsifier (Soya lecithin)", "Milk solids"]);
  });

  it("understands an allergen line without the word 'contains'", () => {
    const text = fromRows({ ingredients: ["Sugar"], statements: ["wheat, milk"] });
    expect(toRows(text)).toEqual({
      ingredients: ["Sugar"],
      statements: ["Contains wheat, milk"],
    });
  });

  it("leaves out empty rows and extra commas", () => {
    expect(fromRows({ ingredients: ["", " Sugar, ", "Salt."], statements: ["  "] })).toBe(
      "Sugar, Salt.",
    );
    expect(fromRows({ ingredients: ["  "], statements: [] })).toBe("");
  });
});

describe("isUnclear", () => {
  it("finds the row of a word that was hard to read", () => {
    expect(isUnclear("Emulsifier (Soya lecithin)", ["lecithin"])).toBe(true);
    expect(isUnclear("INS 150d", ["INS150d"])).toBe(true);
    expect(isUnclear("Sugar", ["lecithin", "", "-"])).toBe(false);
  });

  it("still marks a whole line that the shopper left for later", () => {
    const line = "Edible vegetab1e oil (palm oi1)";
    expect(isUnclear(line, [line])).toBe(true);
    expect(isUnclear("Sugar", [line])).toBe(false);
  });

  it("marks a word that could not be read at all", () => {
    expect(isUnclear("[?] solids", [])).toBe(true);
    expect(isUnclear("?", [])).toBe(true);
  });
});

describe("needsCheck", () => {
  const clear = { unclear: [], cutOff: false };

  it("goes straight to the result when everything was read clearly", () => {
    expect(needsCheck(exampleLabel, clear)).toBe(false);
  });

  it("asks a person first when something was not clear", () => {
    expect(needsCheck("Sugar, Salt", { ...clear, unclear: ["Salt"] })).toBe(true);
    expect(needsCheck("Sugar, Salt", { ...clear, cutOff: true })).toBe(true);
    expect(needsCheck("Sugar, [?]", clear)).toBe(true);
    expect(needsCheck("Sugar. Contains [?]", clear)).toBe(true);
  });
});
