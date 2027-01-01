import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Tag } from "@/components/ui/tag";
import { ingredientPhotos } from "@/config/pictures";
import type { IngredientDetails, ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { ItemPicture } from "@/features/pictures/item-picture";
import { cn } from "@/lib/cn";
import { columnsFor, oneRowFrom } from "./columns";
import { needsLook } from "./filters";
import { ItemTags } from "./item-tags";
import { ItemTitle, usePercent } from "./item-title";
import { Looking } from "./looking";
import { useResult } from "./result-context";
import { Thumb } from "./thumb";
import { useExplanation } from "./use-explanation";
import { useWarnings } from "./use-warnings";
import styles from "./wall.module.css";
import { WarningTag } from "./warning-tag";

/** A photo, or its job or number. Otherwise the name would stand there twice. */
const hasOwnPicture = (record: IngredientDetails | undefined) =>
  record !== undefined &&
  (record.slug in ingredientPhotos ||
    record.functionalClasses.length > 0 ||
    record.insNumber !== null);

type TileProps = {
  item: ResultItem;
  place: number;
  sizes: string;
  /** It was not in our records, and now Clara has found it. */
  turns: boolean;
  /** The warnings in place of what it is. */
  warnings: boolean;
  /** A phone shows it only when the person asks for the whole list. */
  later: boolean;
};

/** Says without words that a tile opens. */
const Arrow = () => <ChevronRight aria-hidden className={styles.arrow} />;

/** The sentence on a tile. */
function useSentence() {
  const explanation = useExplanation();
  const warningsOf = useWarnings();
  const { recordOf } = useResult();
  return (item: ResultItem, warnings: boolean) =>
    warnings ? warningsOf(recordOf(item)).join(" ") : explanation(item);
}

/** A photo with the name below it. */
function PhotoTile({ item, place, sizes, turns, warnings, later }: TileProps) {
  const t = useTranslations("result.tags");
  const record = useResult().recordOf(item);
  const sentence = useSentence();
  const percent = usePercent()(item);

  return (
    <li
      data-item={item.key}
      data-later={later || undefined}
      className={cn(styles.tile, turns && styles.turns)}
      style={{ "--place": Math.min(place, 12) } as CSSProperties}
    >
      <div data-picture className={styles.picture}>
        <ItemPicture
          item={item}
          record={record}
          crop="tile"
          sizes={sizes}
          eager={place < 8}
        />
        {percent ? <span className={styles.percent}>{percent.share}</span> : null}
        <Arrow />
      </div>
      <div className={styles.words}>
        <ItemTitle item={item} className={styles.open!} />
        <p className={styles.explanation}>{sentence(item, warnings)}</p>
        <div className={styles.allTags}>
          <ItemTags item={item} groups />
        </div>
        <div className={cn(styles.signs, styles.fewTags)}>
          {item.allergens.length > 0 ? <Tag tone="notice">{t("allergen")}</Tag> : null}
          <WarningTag record={record} />
          {record?.foundByAi ? <Tag>{t("foundByAi")}</Tag> : null}
        </div>
      </div>
    </li>
  );
}

/** No photo and no job to show: the name itself is the picture. */
function NameTile({ item, place, turns, warnings, later }: TileProps) {
  const t = useTranslations("result.tags");
  const { nameOf, recordOf } = useResult();
  const record = recordOf(item);
  const sentence = useSentence();
  const looking = item.status === "looking";
  const percent = usePercent()(item);
  const look = needsLook(item);
  const { name } = splitName(nameOf(item));

  return (
    <li
      data-item={item.key}
      data-later={later || undefined}
      data-picture
      className={cn(
        styles.tile,
        styles.named,
        record && styles.known,
        look && styles.look,
        looking && styles.looking,
        turns && styles.turns,
      )}
      style={
        {
          "--place": Math.min(place, 12),
          "--longest": Math.max(4, ...name.split(/[\s-]+/).map((word) => word.length)),
        } as CSSProperties
      }
      data-long={name.length > 40 ? "very" : name.length > 18 || undefined}
    >
      <ItemTitle item={item} className={styles.open!} />
      {looking ? null : (
        <p className={look ? styles.question : styles.explanation}>
          {sentence(item, warnings)}
        </p>
      )}
      <div className={styles.foot}>
        {percent ? <span className={styles.percent}>{percent.share}</span> : null}
        <div className={styles.signs}>
          {item.allergens.length > 0 ? <Tag tone="notice">{t("allergen")}</Tag> : null}
          <WarningTag record={record} />
        </div>
        {look ? <strong>{t("check")}</strong> : null}
        {looking ? <Looking /> : null}
        {record || look || looking ? null : <span>{t("unknown")}</span>}
        {record?.foundByAi ? <span>{t("foundByAi")}</span> : null}
      </div>
      <Arrow />
    </li>
  );
}

type WallProps = {
  items: ResultItem[];
  /** The other ingredients of the label, small and dark, while a filter is on. */
  rest: ResultItem[];
  /** The photos open one after another, only the first time. */
  fresh: boolean;
  /** The keys of what was not in our records when the page opened. */
  lookedUp: string[];
  /** Shows the warnings, because the person asked for them. */
  warnings: boolean;
  /** What a phone does not show yet. */
  later: ResultItem[];
};

export function Wall({ items, rest, fresh, lookedUp, warnings, later }: WallProps) {
  const { open, recordOf, nameOf } = useResult();
  const columns = columnsFor(items.length);
  const beside = items.length <= 4 && rest.length <= 10;

  return (
    <div className={styles.board} data-beside={beside || undefined}>
      <ul
        className={cn(styles.wall, fresh && styles.fresh)}
        data-few={items.length === 1 ? "one" : items.length <= 4 ? "some" : undefined}
        data-one-row={oneRowFrom(items.length)}
        data-sentences={items.length <= 5 || undefined}
        style={
          Object.fromEntries(
            columns.map((count, screen) => [`--columns-${screen}`, count]),
          ) as CSSProperties
        }
      >
        {items.map((item, place) => {
          const Tile = hasOwnPicture(recordOf(item)) ? PhotoTile : NameTile;
          return (
            <Tile
              key={item.key}
              item={item}
              place={place}
              turns={lookedUp.includes(item.key) && item.status === "matched"}
              warnings={warnings}
              later={later.includes(item)}
              sizes={`(min-width: 90rem) ${Math.ceil(100 / columns[5]!)}vw, ${Math.ceil(100 / columns[3]!)}vw`}
            />
          );
        })}
      </ul>
      {rest.length > 0 ? (
        // Only for the eye and the mouse. "All" shows the same to everybody.
        <div
          aria-hidden
          className={styles.rest}
          data-many={rest.length > 14 || undefined}
          style={{ "--rest": rest.length } as CSSProperties}
        >
          {rest.map((item) => (
            <span
              key={item.key}
              data-rest={item.key}
              data-look={needsLook(item) || undefined}
              title={nameOf(item)}
              onClick={() => open(item)}
            >
              <Thumb item={item} />
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
