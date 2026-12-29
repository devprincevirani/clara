import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";

type ItemSectionProps = {
  title: string;
  intro?: string;
  /** Keys of the items to list. The section disappears when it is empty. */
  keys: string[];
  /** The second line of a row. */
  note: (item: ResultItem) => ReactNode;
};

/** A titled list of ingredients. Every row opens the details sheet. */
export function ItemSection({ title, intro, keys, note }: ItemSectionProps) {
  const { itemAt, nameOf, open } = useResult();
  if (keys.length === 0) return null;

  return (
    <section>
      <h2 className="text-2xl font-bold">{title}</h2>
      {intro ? <p className="mt-2 max-w-prose text-ink-soft">{intro}</p> : null}
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {keys.map((key) => {
          const item = itemAt(key);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => open(item)}
                className="flex min-h-14 w-full items-center gap-4 py-3 text-left transition-colors hover:bg-surface"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-action">
                    {nameOf(item)}
                  </span>
                  <span className="block text-base text-ink-soft">
                    {note(item)}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0 text-control" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
