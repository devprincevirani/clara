import { describe, expect, it } from "vitest";
import { buildResult } from "@/features/ingredients/build-result";
import { matchLabel } from "@/features/ingredients/match";
import type { FactKind, IngredientDetails, ResultItem } from "@/features/ingredients/result";
import { filterItems } from "@/features/scan/result/filters";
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

  it("counts people and side effects as warnings, but not a daily limit", () => {
    const { items } = buildResult(matchLabel("Salt, Sugar, Atta, Peanut", seedIndex), {});
    const records = [record("WHAT", "AVOID"), record("EFFECT"), record("LIMIT"), record("CAUTION")];
    const { warnings } = filterItems(items, (item) => records[items.indexOf(item)]);
    expect(names(warnings)).toEqual(["Salt", "Sugar"]);
  });
});
