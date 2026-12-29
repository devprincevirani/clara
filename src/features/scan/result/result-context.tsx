"use client";

import { createContext, useContext } from "react";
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
};

export const ResultContext = createContext<ResultContextValue | null>(null);

/** Shared by all sections of the result page. */
export function useResult() {
  const value = useContext(ResultContext);
  if (!value) throw new Error("useResult needs a ResultContext.");
  return value;
}
