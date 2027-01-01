import { describe, expect, it } from "vitest";
import { matchLabel, type MatchedItem } from "@/features/ingredients/match";
import { seedIndex } from "./seed-index";

const label = (text: string) => matchLabel(text, seedIndex);

function only(text: string): MatchedItem {
  const { items } = label(text);
  expect(items).toHaveLength(1);
  return items[0]!;
}

/** Short form for comparing: "status:slug". */
function show({ match }: MatchedItem): string {
  if (match.status === "matched") return `matched:${match.ingredient.slug}`;
  if ("ingredients" in match) {
    return `${match.status}:${match.ingredients.map((i) => i.slug).join("+")}`;
  }
  return match.status;
}
const groups = (item: MatchedItem) => item.allergens.map(({ group }) => group);

describe("known ingredients", () => {
  it.each([
    ["Sugar", "sugar"],
    ["MAIDA", "refined-wheat-flour"],
    ["Refined Wheat Flour (Maida) (63%)", "refined-wheat-flour"],
    ["Iodised salt", "salt"],
    ["Sucrose", "sugar"],
    ["INS 211", "sodium-benzoate"],
    ["E211", "sodium-benzoate"],
    ["E 500 (ii)", "sodium-bicarbonate"],
    ["INS 322", "lecithin"],
    ["INS 322(i)", "lecithin"],
    ["Citric acid (INS 330)", "citric-acid"],
    ["INS 330 (Citric acid)", "citric-acid"],
    ["Citric acid (E330)*", "citric-acid"],
  ])("finds %j", (text, slug) => {
    const item = only(text);
    expect(show(item)).toBe(`matched:${slug}`);
    expect(item.parts).toEqual([]);
  });

  it("reads the additives behind a class", () => {
    const item = only("Acidity Regulators (INS 330, 296)");
    expect(item.match).toEqual({
      status: "group",
      additiveClass: "acidity-regulator",
    });
    expect(item.parts.map(show)).toEqual(["matched:citric-acid", "unknown"]);
  });

  it("reads the ingredients of a mixture", () => {
    const item = only("Choco chips (Sugar, Cocoa solids, Vanillin)");
    expect(show(item)).toBe("group");
    expect(item.parts.map(show)).toEqual([
      "matched:sugar", "matched:cocoa-solids", "unknown",
    ]);
  });

  it("treats a food category as a heading", () => {
    const item = only("Edible Vegetable Oil (Palm oil)");
    expect(show(item)).toBe("group");
    expect(item.parts.map(show)).toEqual(["unknown"]);
    // Without brackets, the category is all we know about the ingredient.
    expect(show(only("Edible vegetable oil"))).toBe("unknown");
  });

  it("splits a pair only when it knows both", () => {
    expect(only("Sugar and salt").parts.map(show)).toEqual([
      "matched:sugar", "matched:salt",
    ]);
    expect(
      show(only("Citric acid and fatty acid esters of glycerol")),
    ).toBe("unknown");
  });
});

describe("unknown ingredients", () => {
  it.each(["Sorbitol (INS 420)", "INS 420 (Sorbitol)"])(
    "sees one ingredient in %s, although we know neither",
    (text) => {
      const item = only(text);
      expect(show(item)).toBe("unknown");
      expect(item.name).toContain("Sorbitol");
      expect(item.parts).toEqual([]);
    },
  );

  it.each(["Vanillin", "INS 999", "Sodium carbonate", "Malt", "Xyz (abc)"])(
    "does not guess for %j",
    (text) => {
      expect(show(only(text))).toBe("unknown");
    },
  );

  it("does not take a family number for one of its members", () => {
    // 500 covers several carbonates. We only know 500(ii).
    expect(show(only("INS 500"))).toBe("unknown");
  });
});

describe("spelling mistakes", () => {
  it.each([
    ["Citrc acid", "citric-acid"],
    ["Tartrazin", "tartrazine"],
    ["Suagr", "sugar"],
    ["Sodium benzoat", "sodium-benzoate"],
    ["Citricacid", "citric-acid"],
  ])("only suggests a record for %j", (text, slug) => {
    expect(show(only(text))).toBe(`suggestion:${slug}`);
  });
});

describe("allergens", () => {
  it.each([
    "Soya lecithin (INS 322)",
    "INS 322 (Soya lecithin)",
    "Lecithin (Soy lecithin)",
    "Lecithin (soy)",
    "Soy lecithin",
  ])("finds soy in %j", (text) => {
    const item = only(text);
    expect(show(item)).toBe("matched:soy-lecithin");
    expect(groups(item)).toEqual(["SOY"]);
  });

  it("finds soy when the name has a mistake and the number is general", () => {
    const item = only("Soya lecitin (INS 322)");
    expect(show(item)).toBe("suggestion:soy-lecithin");
    expect(groups(item)).toEqual(["SOY"]);
  });

  it("does not say soy when the label only says lecithin", () => {
    expect(groups(only("Lecithin (INS 322)"))).toEqual([]);
  });

  it.each([
    ["Wheat bran", "GLUTEN_CEREAL"],
    ["Wholewheat flour", "GLUTEN_CEREAL"],
    ["Malt extract", "GLUTEN_CEREAL"],
    ["Skimmed milk powder", "MILK"],
    ["Sodium caseinate", "MILK"],
    ["Egg powder", "EGG"],
    ["Cashewnuts", "NUT"],
    ["Hydrolysed soya protein", "SOY"],
    ["Prawn powder", "CRUSTACEAN"],
    ["Fish oil", "FISH"],
    ["Sulphur dioxide", "SULPHITE"],
    ["INS 223", "SULPHITE"],
  ])("finds the allergen in %j", (text, group) => {
    expect(groups(only(text))).toEqual([group]);
  });

  it.each([
    "Buckwheat", "Maltodextrin", "Coconut", "Coconut milk powder", "Nutmeg",
    "Cocoa butter", "Eggplant", "Galactose", "Gluten free flour",
    "Sulphite ammonia caramel",
  ])("finds none in %j", (text) => {
    expect(groups(only(text))).toEqual([]);
  });

  it("keeps an allergen that is only named in brackets", () => {
    const item = only("Dextrose (wheat)");
    expect(item.parts.flatMap(groups)).toEqual(["GLUTEN_CEREAL"]);
  });

  it("reads allergen statements", () => {
    const { statements } = label("Sugar. Contains wheat, milk. May contain nuts.");
    expect(
      statements.map((s) => [s.kind, s.allergens.map((a) => a.group)]),
    ).toEqual([
      ["contains", ["GLUTEN_CEREAL", "MILK"]],
      ["may-contain", ["NUT"]],
    ]);
  });

  it("never turns 'does not contain' into an allergen", () => {
    const [statement] = label("Sugar. Does not contain egg.").statements;
    expect(statement!.allergens).toEqual([]);
  });
});

describe("name and number that do not agree", () => {
  it.each(["Tartrazine (INS 211)", "INS 211 (Tartrazine)"])(
    "asks the user to check %j",
    (text) => {
      const { match } = only(text);
      expect(match.status).toBe("conflict");
    },
  );

  it("keeps the allergens of both", () => {
    expect(groups(only("Tartrazine (INS 223)"))).toEqual(["SULPHITE"]);
  });
});

describe("whole label", () => {
  it("puts an ingredient from a 'contains' sentence back in the list", () => {
    const { items, statements } = label(
      "Sugar, Salt. CONTAINS PERMITTED NATURAL COLOUR (INS 150d)",
    );
    expect(statements).toEqual([]);
    expect(items.map(show)).toEqual(["matched:sugar", "matched:salt", "group"]);
    expect(items[2]!.parts.map(show)).toEqual(["matched:caramel-iv"]);
  });

  it("keeps the order of the label", () => {
    const { items } = label("Salt, Xyz, Sugar");
    expect(items.map(({ name }) => name)).toEqual(["Salt", "Xyz", "Sugar"]);
  });

  it.each([
    ["open brackets", "(".repeat(5000)],
    ["nested names", "a(".repeat(2500)],
    ["spaces", `a${" ".repeat(4998)}b`],
    ["commas", "a,".repeat(2500)],
    ["numbers", "500(ii)".repeat(700)],
    ["'and'", "and ".repeat(1250)],
    ["'contains'", "contains ".repeat(555)],
  ])("stays fast with 5,000 characters of %s", (_, text) => {
    // The best of three: a busy computer must not look like slow code.
    const times = [1, 2, 3].map(() => {
      const start = performance.now();
      label(text);
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(500);
  });
});
