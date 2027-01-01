import { hasWarning } from "@/features/ingredients/facts";
import type { IngredientDetails, ResultItem } from "@/features/ingredients/result";

type RecordOf = (item: ResultItem) => IngredientDetails | undefined;
type Test = (item: ResultItem, record: IngredientDetails | undefined) => boolean;

/** A name that is almost right, or a name and a number that do not match. */
export const needsLook = ({ status }: Pick<ResultItem, "status">) =>
  status === "suggestion" || status === "conflict";

const tests = {
  all: () => true,
  allergens: (item) => item.allergens.length > 0,
  warnings: (_, record) => record !== undefined && hasWarning(record),
  check: needsLook,
  additives: (_, record) => record?.kind === "ADDITIVE",
  sugar: (_, record) => record?.isAddedSugar === true,
  looking: ({ status }) => status === "looking",
  unknown: (item, record) => !record && !needsLook(item) && item.status !== "looking",
} satisfies Record<string, Test>;

export type Filter = keyof typeof tests;
export type FilteredItems = Record<Filter, ResultItem[]>;
export const filters = Object.keys(tests) as Filter[];

/** The ingredients that belong to each filter, always in the order of the label. */
export function filterItems(items: ResultItem[], recordOf: RecordOf): FilteredItems {
  return Object.fromEntries(
    filters.map((name) => [
      name,
      items.filter((item) => tests[name](item, recordOf(item))),
    ]),
  ) as FilteredItems;
}
