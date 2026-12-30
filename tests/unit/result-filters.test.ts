import { describe, expect, it } from "vitest";
import { buildResult } from "@/features/ingredients/build-result";
import { matchLabel } from "@/features/ingredients/match";
import type { IngredientDetails } from "@/features/ingredients/result";
import { filterItems } from "@/features/scan/result/filters";
import { seedIndex } from "./seed-index";

const { items } = buildResult(
  matchLabel("Salt, Citric acid (INS 330), Tartrazine (INS 211), Wheat bran, Citrc acid", seedIndex),
  {},
);
const record = { kind: "FOOD" } as unknown as IngredientDetails;

describe("filterItems", () => {
  it("keeps what needs a look apart from what we do not know", () => {
    const { all, check, unknown } = filterItems(items, ({ status }) =>
      status === "matched" ? record : undefined,
    );
    expect(all).toEqual(items);
    expect(check.map(({ name }) => name)).toEqual(["Tartrazine", "Citrc acid"]);
    expect(unknown.map(({ name }) => name)).toEqual(["Wheat bran"]);
  });
});
