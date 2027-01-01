import { useTranslations } from "next-intl";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { site } from "@/config/site";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import type { LabelResult, ResultItem } from "@/features/ingredients/result";
import { useRouter } from "@/i18n/navigation";
import { useBackCloses } from "@/lib/use-back-closes";
import { saveLabelText } from "../label-store";
import { replaceName } from "../replace-name";
import { NextLabel, PhotoDrop, TopActions } from "./actions";
import { AllergenNotice } from "./allergen-notice";
import { Counts } from "./counts";
import { Details } from "./details/details";
import { filterItems, type Filter } from "./filters";
import { LabelText } from "./label-text";
import { bringIntoView, isOnScreen, moveWith } from "./move";
import { createResultContext, ResultContext } from "./result-context";
import styles from "./result.module.css";
import { Rows } from "./rows";
import { Tools } from "./tools";
import { Wall } from "./wall";

export type View = "photos" | "list";

type ResultProps = {
  text: string;
  result: LabelResult;
  /** The companies that may get the next photo. Empty: only typing. */
  readers: PhotoCompany[];
  view: View;
  onView: (view: View) => void;
  /** The name that was just corrected. The new result starts there. */
  correctedRef: RefObject<string | null>;
};

/** The picture of one ingredient on the page, in every view. */
const pictureOf = (key: string) =>
  document.querySelector<HTMLElement>(
    `[data-item="${key}"][data-picture], [data-item="${key}"] [data-picture], [data-rest="${key}"]`,
  );

const photoOf = (element: Element | null) =>
  ({ name: "photo", kind: "photo", element }) as const;

/** The large photo of the details, and what lies on it and comes later. */
function detailsParts() {
  const details = document.querySelector("[data-details]");
  if (!details) return null;
  return [
    photoOf(details.querySelector("[data-large-photo]")),
    ...[...details.querySelectorAll("[data-late]")].map(
      (element, index) => ({ name: `late-${index}`, kind: "late", element }) as const,
    ),
  ];
}

export function Result({
  text,
  result,
  readers,
  view,
  onView,
  correctedRef,
}: ResultProps) {
  const t = useTranslations("result.ingredients");
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  /** What the page shows. The buttons change at once, the page moves after them. */
  const [layout, setLayout] = useState({ filter, view });
  /** The open details, and the tile they were opened from. */
  const [opened, setOpened] = useState<{ item: ResultItem; from: string } | null>(null);
  const [fresh, setFresh] = useState(true);
  const tools = useRef<HTMLDivElement>(null);
  const selected = opened?.item ?? null;

  const open = useCallback((item: ResultItem) => {
    moveWith(
      () => {
        const details = detailsParts();
        const tile = pictureOf(item.key);
        // The allergens above also open details. Then the tile can be far away.
        return details ?? [photoOf(tile && isOnScreen(tile) ? tile : null)];
      },
      () => {
        setFresh(false);
        setOpened({ item, from: item.key });
      },
    );
  }, []);

  /** Back to the tile of the ingredient we ended on, also with the Back button. */
  const close = useCallback(() => {
    const key = document.querySelector("[data-details]")?.getAttribute("data-details");
    moveWith(
      () => {
        const details = detailsParts();
        if (details) return details;
        const tile = key ? pictureOf(key) : null;
        if (tile) bringIntoView(tile);
        return [photoOf(tile)];
      },
      () => setOpened(null),
    );
  }, []);
  useBackCloses(selected !== null, close);

  const context = useMemo(
    () => createResultContext(result, selected, open),
    [result, selected, open],
  );
  const items = useMemo(
    () => filterItems(result.ingredients.map(context.itemAt), context.recordOf),
    [result, context],
  );
  const shown = items[layout.filter];

  /** Every picture goes to its new place. */
  function rearrange(change: () => void) {
    moveWith(
      () =>
        result.ingredients.flatMap((key) => {
          const element = pictureOf(key);
          return element && isOnScreen(element)
            ? [{ name: `item-${key.replaceAll(".", "-")}`, kind: "tile", element }]
            : [];
        }),
      () => {
        setFresh(false);
        change();
      },
    );
  }

  function chooseFilter(next: Filter) {
    setFilter(next);
    rearrange(() => {
      setLayout((now) => ({ ...now, filter: next }));
      // On a phone the photos stand low. Then the change would happen out of sight.
      const bottom = tools.current?.getBoundingClientRect().bottom ?? 0;
      if (bottom > window.innerHeight * 0.65) {
        tools.current?.scrollIntoView({ block: "start", behavior: "instant" });
      }
    });
  }

  function chooseView(next: View) {
    onView(next);
    rearrange(() => setLayout((now) => ({ ...now, view: next })));
  }

  function correct(item: ResultItem, name: string) {
    const newText = replaceName(text, item.name, name);
    if (newText !== text) {
      correctedRef.current = name;
      saveLabelText(newText);
      return;
    }
    // The open details have their own place in the history. The new page takes it.
    if (selected) router.replace(site.links.check);
    else router.push(site.links.check);
  }

  /** The ingredient we ended on may not be in the filter. Then where we began. */
  function focusTile(key: string) {
    const button = (of: string | undefined) =>
      document.querySelector<HTMLElement>(`[data-item="${of}"] h3 button`);
    const target =
      button(key) ??
      button(opened?.from) ??
      tools.current?.querySelector<HTMLElement>("input:checked");
    if (!target) return;
    bringIntoView(target);
    target.focus({ preventScroll: true });
  }

  const goToCorrected = useEffectEvent(() => {
    const item = items.all.find((other) => context.nameOf(other) === correctedRef.current);
    correctedRef.current = null;
    if (item) focusTile(item.key);
  });
  useEffect(() => goToCorrected(), []);

  return (
    <ResultContext value={context}>
      <div data-night-page className={styles.page}>
        <TopActions readers={readers} />
        {readers.length > 0 ? <PhotoDrop /> : null}
        <div className={styles.top}>
          <Counts items={items} />
          <AllergenNotice items={items} />
        </div>
        <section>
          <h2 className="sr-only">{t("title")}</h2>
          <div ref={tools} className={styles.start}>
            <Tools
              items={items}
              filter={filter}
              onFilter={chooseFilter}
              view={view}
              onView={chooseView}
            />
          </div>
          {layout.view === "photos" ? (
            <Wall
              items={shown}
              rest={items.all.filter((item) => !shown.includes(item))}
              fresh={fresh}
            />
          ) : (
            <Rows items={shown} onCorrect={correct} />
          )}
        </section>
        <LabelText items={items} readers={readers} />
        <NextLabel readers={readers} />
      </div>
      {opened ? (
        <Details
          item={opened.item}
          onGo={(item) => setOpened({ ...opened, item })}
          onClose={close}
          onClosed={focusTile}
          onCorrect={correct}
        />
      ) : null}
    </ResultContext>
  );
}
