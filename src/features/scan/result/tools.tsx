import { TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ChangeEvent, ReactNode } from "react";
import { filters, type Filter, type FilteredItems } from "./filters";
import type { View } from "./result";
import { useResult } from "./result-context";
import styles from "./result.module.css";

type PickProps = {
  name: string;
  checked: boolean;
  onPick: () => void;
  children: ReactNode;
};

/** A radio button that looks like a small button. */
function Pick({ name, checked, onPick, children }: PickProps) {
  return (
    <label className={styles.pick}>
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          // On a phone a part of it can be past the edge.
          event.target.scrollIntoView({ block: "nearest", inline: "center" });
          onPick();
        }}
      />
      <span>{children}</span>
    </label>
  );
}

/** What the chosen filter shows, in one sentence. */
function useNote() {
  const t = useTranslations("result.notes");
  const format = useFormatter();
  const { nameOf } = useResult();

  return (filter: Filter, items: FilteredItems) => {
    const count = items[filter].length;
    if (filter === "sugar") {
      return t("sugar", { names: format.list(items.sugar.map(nameOf)) });
    }
    return t(filter, { count });
  };
}

type ToolsProps = {
  items: FilteredItems;
  filter: Filter;
  onFilter: (filter: Filter) => void;
  view: View;
  onView: (view: View) => void;
};

export function Tools({ items, filter, onFilter, view, onView }: ToolsProps) {
  const t = useTranslations("result.filters");
  const views = useTranslations("result.views");
  const note = useNote()(filter, items);
  const useful = filters.filter((name) => items[name].length > 0);

  return (
    <div className={styles.tools}>
      {/* With one ingredient there is nothing to choose. */}
      {items.all.length > 1 && useful.length > 1 ? (
        <fieldset className={styles.filters}>
          <legend className="sr-only">{t("title")}</legend>
          <div className={styles.choices}>
            {useful.map((name) => (
              <Pick
                key={name}
                name="filter"
                checked={name === filter}
                onPick={() => onFilter(name)}
              >
                {name === "warnings" || name === "check" ? (
                  <TriangleAlert aria-hidden className={styles.sign} />
                ) : null}
                {t(name)} <b>{items[name].length}</b>
              </Pick>
            ))}
          </div>
        </fieldset>
      ) : null}
      <fieldset className={styles.views}>
        <legend className="sr-only">{views("title")}</legend>
        {(["photos", "list"] as const).map((name) => (
          <Pick key={name} name="view" checked={name === view} onPick={() => onView(name)}>
            {views(name)}
          </Pick>
        ))}
      </fieldset>
      <p role="status" className={styles.note} data-arrow={(filter === "all" && items.all.length > 1) || undefined}>
        <span>{note}</span>
      </p>
    </div>
  );
}
