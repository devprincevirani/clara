import { describe, expect, it } from "vitest";
import { parseLabel, type LabelItem } from "@/features/ingredients/parse-list";

/** Short form for comparing: "Name [part, part]". */
const show = ({ name, parts }: LabelItem): string =>
  parts.length ? `${name} [${parts.map(show).join(", ")}]` : name;
const items = (text: string) => parseLabel(text).items.map(show);
const statements = (text: string) =>
  parseLabel(text).statements.map(({ kind, text }) => [kind, text]);

describe("ingredient list", () => {
  it("splits on commas and semicolons", () => {
    expect(items("Sugar, Salt; Cocoa solids.")).toEqual([
      "Sugar", "Salt", "Cocoa solids",
    ]);
  });

  it("drops the heading", () => {
    expect(items("INGREDIENTS: Sugar, Salt")).toEqual(["Sugar", "Salt"]);
    expect(items("List of ingredients - Sugar")).toEqual(["Sugar"]);
  });

  it("keeps brackets inside brackets together", () => {
    expect(
      items("Choco chips [Sugar, Emulsifier (Soya lecithin (INS 322))], Salt"),
    ).toEqual([
      "Choco chips [Sugar, Emulsifier [Soya lecithin [INS 322]]]", "Salt",
    ]);
  });

  it("keeps the roman number with its INS number", () => {
    expect(items("Raising agents [INS 503(ii), 500 (ii)]")).toEqual([
      "Raising agents [INS 503(ii), 500 (ii)]",
    ]);
  });

  it("splits numbers that have no space after the comma", () => {
    expect(items("Colours (102,110,150d)")).toEqual(["Colours [102, 110, 150d]"]);
  });

  it.each([
    ["Wheat flour (63%)", 63],
    ["Wheat flour 63.5 %", 63.5],
    ["Wheat flour (12,5%)", 12.5],
    ["Wheat flour (min. 10%)", 10],
    ["Wheat flour", null],
  ])("reads the amount in %j", (text, percent) => {
    const [item, ...others] = parseLabel(text).items;
    expect(others).toEqual([]);
    expect(item).toMatchObject({ name: "Wheat flour", percent, parts: [] });
  });

  it("keeps the exact text of the label", () => {
    const [item] = parseLabel("Emulsifier (INS 322 (i)), Salt").items;
    expect(item!.text).toBe("Emulsifier (INS 322 (i))");
  });

  it("joins lines when the list has commas", () => {
    expect(items("Refined wheat\nflour, Milk\nsolids")).toEqual([
      "Refined wheat flour", "Milk solids",
    ]);
  });

  it("uses lines when the list has no commas", () => {
    expect(items("Sugar\nSalt\n\nCocoa solids")).toEqual([
      "Sugar", "Salt", "Cocoa solids",
    ]);
  });

  it("loses nothing when a bracket is missing", () => {
    expect(items("Emulsifier (INS 322, Sugar, Salt")).toEqual([
      "Emulsifier [INS 322, Sugar, Salt]",
    ]);
    expect(items("Sugar), Salt")).toEqual(["Sugar", "Salt"]);
  });

  it.each(["", "   ", ",,;", "()", "Ingredients:"])("finds nothing in %j", (text) => {
    expect(parseLabel(text)).toEqual({ items: [], statements: [] });
  });
});

describe("packs with more than one list", () => {
  const noodles =
    "Noodles: Refined wheat flour (62%), Palm oil, Salt. Tastemaker: Salt, Sugar, Citric acid (INS 330). Contains wheat.";

  it("keeps the last word of one list apart from the next list", () => {
    expect(parseLabel(noodles).items.map(({ name }) => name)).toEqual([
      "Refined wheat flour",
      "Palm oil",
      "Salt",
      "Salt",
      "Sugar",
      "Citric acid",
    ]);
  });

  it("works with a title on a new line", () => {
    const names = parseLabel("Noodles: Flour, Salt\nMasala mix: Sugar, Onion").items.map(
      ({ name }) => name,
    );
    expect(names).toEqual(["Flour", "Salt", "Sugar", "Onion"]);
  });

  it("keeps the title in the text, because the pack shows it", () => {
    expect(parseLabel(noodles).items[3]?.text).toBe("Tastemaker: Salt");
  });

  it("keeps the job of an additive and a title that names an allergen", () => {
    const names = parseLabel("Sugar. Colour: Caramel. Peanut filling: Salt").items.map(
      ({ name }) => name,
    );
    expect(names).toEqual(["Sugar", "Colour: Caramel", "Peanut filling: Salt"]);
  });
});

describe("statements", () => {
  it("separates them from the list", () => {
    const text = "Sugar, Salt. Contains wheat, milk. May contain traces of nuts.";
    expect(items(text)).toEqual(["Sugar", "Salt"]);
    expect(statements(text)).toEqual([
      ["contains", "Contains wheat, milk"],
      ["may-contain", "May contain traces of nuts"],
    ]);
  });

  it("finds them without a full stop", () => {
    const text = "SUGAR, SALT CONTAINS WHEAT, MILK MAY CONTAIN NUTS";
    expect(items(text)).toEqual(["SUGAR", "SALT"]);
    expect(statements(text)).toEqual([
      ["contains", "CONTAINS WHEAT, MILK"],
      ["may-contain", "MAY CONTAIN NUTS"],
    ]);
  });

  it.each([
    ["Allergen information: Contains soy", "contains"],
    ["Allergens: Wheat, Milk", "contains"],
    ["Allergen advice: Wheat", "contains"],
    ["Made in a facility that also handles nuts", "may-contain"],
    ["Processed on shared equipment with egg", "may-contain"],
    ["Does not contain egg", "does-not-contain"],
    ["Contains no milk", "does-not-contain"],
  ])("reads %j as %j", (text, kind) => {
    expect(items(`Sugar. ${text}.`)).toEqual(["Sugar"]);
    expect(statements(`Sugar. ${text}.`)).toEqual([[kind, text]]);
  });

  it("leaves the word in brackets alone", () => {
    const text = "Chocolate (contains sugar, milk solids), Salt";
    expect(items(text)).toEqual(["Chocolate [sugar, milk solids]", "Salt"]);
    expect(statements(text)).toEqual([]);
  });
});
