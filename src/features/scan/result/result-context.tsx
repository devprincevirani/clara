"use client";

import { createContext, useContext } from "react";
import { allItems } from "@/features/ingredients/build-result";
import type {
  IngredientDetails,
  LabelResult,
  ResultItem,
} from "@/features/ingredients/result";

type ResultContextValue = {
  result: LabelResult;
  /** Finds an item by its key, for example "3.1". */
  itemAt: (key: string) => ResultItem;
  /** The name to show: from the record when we have one, else from the label. */
  nameOf: (item: ResultItem) => string;
  recordOf: (item: ResultItem) => IngredientDetails | undefined;
  open: (item: ResultItem) => void;
  /** The item whose details are open. */
  selected: ResultItem | null;
};

export const ResultContext = createContext<ResultContextValue | null>(null);

export function createResultContext(
  result: LabelResult,
  selectedKey: string | null,
  open: (item: ResultItem) => void,
): ResultContextValue {
  const byKey = new Map(allItems(result.items).map((item) => [item.key, item]));
  const recordOf = (item: ResultItem) =>
    item.status === "matched" ? result.details[item.ingredientIds[0]!] : undefined;
  return {
    result,
    selected: (selectedKey !== null && byKey.get(selectedKey)) || null,
    open,
    recordOf,
    itemAt: (key) => byKey.get(key)!,
    nameOf: (item) => recordOf(item)?.displayName ?? item.name,
  };
}

/** Shared by everything that shows a result. */
export function useResult() {
  const value = useContext(ResultContext);
  if (!value) throw new Error("useResult needs a ResultContext.");
  return value;
}
