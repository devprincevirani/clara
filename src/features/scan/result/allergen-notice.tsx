import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { AllergenGroup } from "@/generated/prisma/enums";
import { AllergenPicture } from "@/features/pictures/allergen-picture";
import { cn } from "@/lib/cn";
import { usePhotoNotes } from "../label-store";
import type { FilteredItems } from "./filters";
import { useResult } from "./result-context";
import styles from "./result.module.css";

type GroupProps = { group: AllergenGroup; onOpen?: () => void; children: ReactNode };

/** One allergen: the food behind it, its name and where the label names it. */
function Group({ group, onOpen, children }: GroupProps) {
  const groupName = useTranslations("allergenGroups");
  const name = groupName(group);

  return (
    <li className={cn(styles.group, onOpen && styles.opens)}>
      <span className={styles.food}>
        <AllergenPicture group={group} eager />
      </span>
      <div>
        <h3>
          {onOpen ? (
            <button type="button" aria-haspopup="dialog" onClick={onOpen}>
              {name}
            </button>
          ) : (
            name
          )}
        </h3>
        <p>{children}</p>
      </div>
    </li>
  );
}

/** Always the first thing after the title, whatever we found. */
export function AllergenNotice({ items }: { items: FilteredItems }) {
  const t = useTranslations("result.allergens");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();
  const { result, open, recordOf } = useResult();
  const { present, possible } = result.allergens;
  const notes = usePhotoNotes();
  const lineMissing =
    notes && !notes.checked && !result.statements.some(({ kind }) => kind === "contains");
  // What AI found is not certain before a person has checked it.
  const unsure =
    items.unknown.length +
    items.looking.length +
    items.check.length +
    items.all.filter((item) => recordOf(item)?.foundByAi).length;

  return (
    <section className={styles.allergens}>
      <header>
        <h2>{t("title")}</h2>
        <p>{t("always")}</p>
      </header>
      {present.length === 0 ? (
        <p className={styles.none}>{t("noneFound")}</p>
      ) : (
        <ul className={styles.groups} data-count={Math.min(present.length, 4)}>
          {present.map(({ group, foundIn }) => {
            const first = items.allergens.find((item) => item.allergens.includes(group));
            return (
              <Group
                key={group}
                group={group}
                onOpen={first ? () => open(first) : undefined}
              >
                {foundIn.length > 0
                  ? t("foundIn", { names: format.list(foundIn) })
                  : t("declaredOnly")}
              </Group>
            );
          })}
        </ul>
      )}
      <div className={styles.more}>
        {possible.length > 0 ? (
          <div className={styles.possible}>
            {possible.map((group) => (
              <span key={group}>
                <AllergenPicture group={group} crop="thumb" eager />
              </span>
            ))}
            <p>
              {t("possible", {
                // Not "and": some names have an "and" themselves.
                names: format.list(possible.map((group) => groupName(group)), {
                  type: "unit",
                }),
              })}
            </p>
          </div>
        ) : null}
        {lineMissing ? <p>{t("lineMissing")}</p> : null}
        {unsure > 0 ? <p>{t("unsure", { count: unsure })}</p> : null}
      </div>
    </section>
  );
}
