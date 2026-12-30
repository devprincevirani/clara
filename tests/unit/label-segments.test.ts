import { describe, expect, it } from "vitest";
import { exampleLabel } from "@/config/example-label";
import { buildResult } from "@/features/ingredients/build-result";
import { matchLabel } from "@/features/ingredients/match";
import { labelRuns, labelSegments } from "@/features/scan/label-segments";
import { replaceName } from "@/features/scan/replace-name";
import { seedIndex } from "./seed-index";

const itemsOf = (text: string) =>
  buildResult(matchLabel(text, seedIndex), {}).items;

const show = (text: string) =>
  labelSegments(itemsOf(text)[0]!).map((s) => (s.item ? `[${s.text}]` : s.text));

describe("labelSegments", () => {
  it.each([
    ["Sugar", ["[Sugar]"]],
    ["Refined wheat flour (maida) (62%)", ["[Refined wheat flour (maida) (62%)]"]],
    ["Emulsifier (Soya lecithin (INS 322))", ["Emulsifier (", "[Soya lecithin (INS 322)]", ")"]],
    ["Colours (102, 150d)", ["Colours (", "[102]", ", ", "[150d]", ")"]],
    ["Flavour enhancers 627 & 631", ["Flavour enhancers ", "[627]", " & ", "[631]"]],
    ["Vanilla mix (xyz)", ["[Vanilla mix]", " (", "[xyz]", ")"]],
    ["Emulsifier", ["[Emulsifier]"]],
  ])("cuts %j", (text, expected) => {
    expect(show(text)).toEqual(expected);
  });

  it.each([
    exampleLabel,
    "Choco chips [Sugar, Emulsifier (INS 322 (i), 471), Xyz], Salt & sugar",
    "Spice mix 12% (contains chilli, INS 621), Broken (INS 330, Sugar",
  ])("never changes the text of the label", (text) => {
    for (const item of itemsOf(text)) {
      const joined = labelSegments(item).map((segment) => segment.text).join("");
      expect(joined).toBe(item.text);
    }
  });
});

describe("labelRuns", () => {
  it("keeps brackets and commas with the word they belong to", () => {
    const runs = labelRuns(itemsOf("Raising agent [INS 500(ii)], Sugar"));
    expect(runs.map((run) => [run.before, run.text, run.after])).toEqual([
      ["", "Raising agent ", ""],
      ["[", "INS 500(ii)", "]"],
      ["", ", ", ""],
      ["", "Sugar", ""],
    ]);
  });

  it("never changes the text of the label", () => {
    const items = itemsOf(exampleLabel);
    const joined = labelRuns(items)
      .map((run) => run.before + run.text + run.after)
      .join("");
    expect(joined).toBe(items.map((item) => item.text).join(", "));
  });
});

describe("replaceName", () => {
  it("replaces one name and nothing else", () => {
    expect(replaceName("Salt, Citrc\nacid (1%)", "Citrc acid", "Citric acid"))
      .toBe("Salt, Citric acid (1%)");
    expect(replaceName("A+B (x), $1", "A+B", "$1 $&")).toBe("$1 $& (x), $1");
  });
});
