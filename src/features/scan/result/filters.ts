import { warningOf } from "@/features/ingredients/facts";
import type { IngredientDetails, ResultItem } from "@/features/ingredients/result";

type RecordOf = (item: ResultItem) => IngredientDetails | undefined;
type Test = (item: ResultItem, record: IngredientDetails | undefined) => boolean;

/** A name that is almost right, or a name and a number that do not match. */
export const needsLook = ({ status }: Pick<ResultItem, "status">) =>
  status === "suggestion" || status === "conflict";

const tests = {
  all: () => true,
  allergens: (item) => item.allergens.length > 0,
  warnings: (_, record) => record !== undefined && warningOf(record) !== null,
  check: needsLook,
  additives: (_, record) => record?.kind === "ADDITIVE",
  sugar: (_, record) => record?.isAddedSugar === true,
  looking: ({ status }) => status === "looking",
  unknown: (item, record) => !record && !needsLook(item) && item.status !== "looking",
} satisfies Record<string, Test>;

export type Filter = keyof typeof tests;
export type FilteredItems = Record<Filter, ResultItem[]>;
export const filters = Object.keys(tests) as Filter[];

/** A long list starts with this many on a phone. */
const first = 12;
const important = ["allergens", "warnings", "check", "looking"] as const;

/**
 * What a phone does not show at first of a long list. Never an ingredient with
 * an allergen, a warning or a question, or one that was "lookedUp" while the
 * person waited. Nothing, when it would save no room.
 */
export function laterItems(items: ResultItem[], recordOf: RecordOf, lookedUp: string[]) {
  const later = items
    .slice(first)
    .filter(
      (item) =>
        !lookedUp.includes(item.key) &&
        !important.some((name) => tests[name](item, recordOf(item))),
    );
  return later.length > 3 ? later : [];
}

/** The ingredients that belong to each filter, always in the order of the label. */
export function filterItems(items: ResultItem[], recordOf: RecordOf): FilteredItems {
  return Object.fromEntries(
    filters.map((name) => [
      name,
      items.filter((item) => tests[name](item, recordOf(item))),
    ]),
  ) as FilteredItems;
}
