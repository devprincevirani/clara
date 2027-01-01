import { describe, expect, it } from "vitest";
import { warningOf } from "@/features/ingredients/facts";
import { buildResult } from "@/features/ingredients/build-result";
import { matchLabel } from "@/features/ingredients/match";
import type { FactKind, IngredientDetails, ResultItem } from "@/features/ingredients/result";
import { filterItems, laterItems } from "@/features/scan/result/filters";
import { seedIndex } from "./seed-index";

const label = "Salt, Citric acid (INS 330), Tartrazine (INS 211), Wheat bran, Citrc acid";
const record = (...kinds: FactKind[]) =>
  ({
    kind: "FOOD",
    facts: kinds.map((kind) => ({
      kind,
      text: "Text.",
      who: null,
      mgPerKg: null,
      quote: null,
      source: null,
    })),
  }) as unknown as IngredientDetails;
const names = (items: ResultItem[]) => items.map(({ name }) => name);

describe("filterItems", () => {
  it("keeps what needs a look apart from what we do not know", () => {
    const { items } = buildResult(matchLabel(label, seedIndex), {});
    const { all, check, unknown, looking } = filterItems(items, ({ status }) =>
      status === "matched" ? record("WHAT") : undefined,
    );
    expect(all).toEqual(items);
    expect(names(check)).toEqual(["Tartrazine", "Citrc acid"]);
    expect(names(unknown)).toEqual(["Wheat bran"]);
    expect(looking).toEqual([]);
  });

  it("does not call an ingredient unknown while Clara looks it up", () => {
    const { items, looking: keys } = buildResult(matchLabel(label, seedIndex), {}, {
      looking: new Set(["wheat bran", "salt"]),
      searched: new Set(),
    });
    const { looking, unknown } = filterItems(items, () => undefined);
    // Salt is in our records, so there is nothing to look up.
    expect(names(looking)).toEqual(["Wheat bran"]);
    expect(names(unknown)).not.toContain("Wheat bran");
    expect(keys).toEqual(["3"]);
  });

  it("says when the official sources had nothing", () => {
    const { items, unknown } = buildResult(matchLabel(label, seedIndex), {}, {
      looking: new Set(),
      searched: new Set(["wheat bran"]),
    });
    expect(unknown).toEqual(["3"]);
    expect(items.filter(({ searched }) => searched).map(({ name }) => name)).toEqual([
      "Wheat bran",
    ]);
  });

  it("counts people, side effects and points to check as warnings, but not a daily limit", () => {
    const { items } = buildResult(matchLabel("Salt, Sugar, Atta, Peanut", seedIndex), {});
    const records = [record("WHAT", "AVOID"), record("EFFECT"), record("LIMIT"), record("CAUTION")];
    const { warnings } = filterItems(items, (item) => records[items.indexOf(item)]);
    expect(names(warnings)).toEqual(["Salt", "Sugar", "Peanut"]);
    // The sign on the tile says which of the two it is.
    expect(records.map(warningOf)).toEqual(["warning", "warning", null, "caution"]);
    expect(warningOf(record("CAUTION", "AVOID"))).toBe("warning");
  });
});

describe("laterItems", () => {
  const foods = (count: number) => Array.from({ length: count }, (_, place) => `Food ${place + 1}`);
  const itemsOf = (list: string[]) => buildResult(matchLabel(list.join(", "), seedIndex), {}).items;
  const plain = () => record("WHAT");

  it("keeps the start of a long list, and never hides an allergen or a question", () => {
    // 14 has an allergen, 15 a name and a number that do not match.
    const items = itemsOf([...foods(13), "Milk solids", "Tartrazine (INS 211)", ...foods(5)]);
    const later = laterItems(items, plain, []);
    expect(names(later)).toEqual(["Food 13", ...foods(5)]);
  });

  it("never hides a warning, a point to check or what was looked up", () => {
    const items = itemsOf(foods(20));
    const warned = new Map([
      [items[13], record("EFFECT")],
      [items[14], record("CAUTION")],
      [items[15], record("LIMIT")],
    ]);
    const later = laterItems(items, (item) => warned.get(item), [items[16]!.key]);
    expect(names(later)).toEqual(["Food 13", "Food 16", "Food 18", "Food 19", "Food 20"]);
  });

  it("shows the whole list when only a few would be left", () => {
    expect(laterItems(itemsOf(foods(15)), plain, [])).toEqual([]);
    expect(laterItems(itemsOf(foods(16)), plain, [])).toHaveLength(4);
  });
});
