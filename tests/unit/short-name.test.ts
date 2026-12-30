import { describe, expect, it } from "vitest";
import { splitName } from "@/features/ingredients/short-name";

describe("splitName", () => {
  it.each([
    ["Sugar", "Sugar", null],
    ["Refined wheat flour (maida)", "Refined wheat flour", "maida"],
    ["Caramel IV (sulphite ammonia caramel)", "Caramel IV", "sulphite ammonia caramel"],
    ["(maida)", "(maida)", null],
  ])("%s", (displayName, name, otherName) => {
    expect(splitName(displayName)).toEqual({ name, otherName });
  });
});
