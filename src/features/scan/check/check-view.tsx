"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import {
  saveCheckedList,
  useLabelText,
  usePhotoNotes,
  usePhotoUrl,
  type PhotoNotes,
} from "../label-store";
import { PhotoButton } from "../photo/photo-button";
import { useScan } from "../photo/scan-provider";
import styles from "./check.module.css";
import { Counter } from "./counter";
import { fromRows, isUnclear, toRows } from "./label-rows";
import { LineCard } from "./line-card";
import type { PhotoView } from "./photo-place";
import { newRow, numberOf, rowElementId, RowList, type Row } from "./row-list";
import { ZoomPhoto } from "./zoom-photo";

/** The shopper first sees the photo and the list, and then the first question. */
const firstCardAfter = 1100;

type CheckFormProps = {
  text: string;
  /** Null when the list was typed. */
  notes: PhotoNotes | null;
  photoUrl: string | null;
};

const waiting = (row: Row) => row.unclear && !row.removed;

function CheckForm({ text, notes, photoUrl }: CheckFormProps) {
  const t = useTranslations("check");
  const scan = useTranslations("scan");
  const allergens = useTranslations("result.allergens");
  const router = useRouter();
  const { read } = useScan();
  const [first] = useState(() => {
    const rows = toRows(text);
    const make = (row: string) => newRow(row, isUnclear(row, notes?.unclear ?? []));
    const ingredients = rows.ingredients.map(make);
    const statements = rows.statements.map(make);
    return {
      ingredients,
      statements,
      unclear: [...ingredients, ...statements].filter(waiting),
    };
  });
  const [ingredients, setIngredients] = useState(first.ingredients);
  const [statements, setStatements] = useState(first.statements);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<PhotoView | null>(null);
  /** The row on the card. It stays there while the card goes away. */
  const [card, setCard] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: first.unclear[0]?.id ?? null,
  });
  const submitButton = useRef<HTMLButtonElement>(null);

  const all = [...ingredients, ...statements];
  const left = all.filter(waiting).length;
  const most = first.unclear.length;
  const asked = all.find((row) => row.id === card.id);
  const elementOf = (row: Row | undefined) =>
    row ? document.getElementById(rowElementId(row)) : null;

  function changeRow(row: Row, now: Partial<Row>) {
    const update = (rows: Row[]) =>
      rows.map((other) => (other.id === row.id ? { ...other, ...now } : other));
    setIngredients(update);
    setStatements(update);
  }

  /** The line is right. The next one comes, and after the last one the card goes. */
  function setRight(value: string) {
    if (!asked) return;
    // Nothing is left of the line: it was not an ingredient.
    changeRow(
      asked,
      value.trim() ? { text: value.trim(), unclear: false } : { unclear: false, removed: true },
    );
    const place = all.indexOf(asked);
    const next = [...all.slice(place + 1), ...all.slice(0, place)].find(waiting);
    setCard(next ? { open: true, id: next.id } : { open: false, id: asked.id });
  }

  const openFirst = useEffectEvent(() => {
    const row = all.find(waiting);
    // Not when the shopper has already started to correct something.
    const typing = document.activeElement instanceof HTMLTextAreaElement;
    if (row && !typing) setCard({ open: true, id: row.id });
  });
  const alreadyChecked = !notes || notes.checked;
  useEffect(() => {
    if (alreadyChecked) return;
    const timer = setTimeout(openFirst, firstCardAfter);
    return () => clearTimeout(timer);
  }, [alreadyChecked]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const texts = (rows: Row[]) => rows.filter((row) => !row.removed).map((row) => row.text);
    const list = fromRows({
      ingredients: texts(ingredients),
      statements: texts(statements),
    });
    if (toRows(list).ingredients.length === 0) return setError(scan("empty"));
    if (list.length > limits.labelText) {
      return setError(scan("tooLong", { max: limits.labelText }));
    }
    // A line that is right now is not asked again when the shopper comes back.
    saveCheckedList(
      list,
      notes && { ...notes, unclear: all.filter(waiting).map((row) => row.text) },
    );
    router.push(site.links.result);
  }

  const askedList = asked && ingredients.includes(asked) ? ingredients : statements;
  const again = (className: string) =>
    notes ? (
      <PhotoButton camera variant="secondary" onPhoto={read} className={className}>
        {t("again")}
      </PhotoButton>
    ) : null;

  return (
    <div className={cn(styles.page, photoUrl && styles.withPhoto)}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t(notes ? "title" : "typedTitle")}</h1>
        <p className="mt-3 max-w-xl text-ink-soft">{t("intro")}</p>
      </div>
      {photoUrl ? (
        <ZoomPhoto url={photoUrl} view={view} onView={setView} className={styles.beside}>
          {again("mr-auto bg-paper hover:bg-surface max-lg:hidden")}
        </ZoomPhoto>
      ) : null}
      <form onSubmit={submit} noValidate className={styles.list}>
        {notes?.cutOff ? <p className={styles.cutOff}>{t("cutOff")}</p> : null}
        <RowList
          title={t("ingredients")}
          rows={ingredients}
          onChange={setIngredients}
          onCheck={(row) => setCard({ open: true, id: row.id })}
          label={(number) => t("ingredient", { number })}
          add={t("addIngredient")}
        />
        <RowList
          title={t("statements")}
          empty={t("noStatement")}
          rows={statements}
          onChange={setStatements}
          onCheck={(row) => setCard({ open: true, id: row.id })}
          label={(number) => t("statement", { number })}
          add={t("addStatement")}
          placeholder={t("statementExample")}
        />
        <div className="mt-4 mb-8 space-y-2">
          <p className="font-semibold">{allergens("always")}</p>
          <p className="text-base text-ink-soft">{scan("privacy")}</p>
          {again(photoUrl ? "mt-3 lg:hidden" : "mt-3")}
        </div>
        <div data-bottom-bar className={cn(styles.bar, most > 0 && left === 0 && styles.done)}>
          {error ? (
            <p role="alert" className="w-full font-semibold text-notice-ink">
              {error}
            </p>
          ) : null}
          {most > 0 ? <Counter left={left} most={most} /> : null}
          <Button
            ref={submitButton}
            type="submit"
            size="large"
            variant={left > 0 ? "secondary" : "primary"}
            className="ml-auto shrink-0 max-sm:px-4"
          >
            {t("submit")}
          </Button>
        </div>
      </form>
      {/* Outside the form above, because the card has a form of its own. */}
      {asked ? (
        <LineCard
          open={card.open}
          line={asked.id}
          text={asked.text}
          name={
            askedList === ingredients
              ? t("ingredient", { number: numberOf(ingredients, asked) })
              : t("statement", { number: numberOf(statements, asked) })
          }
          left={left}
          most={most}
          photoUrl={photoUrl}
          view={view}
          onView={setView}
          row={() => elementOf(asked)}
          onRight={setRight}
          onLater={() => setCard({ open: false, id: asked.id })}
          onClosed={() => {
            if (left === 0) submitButton.current?.focus({ preventScroll: true });
            // Not into the text: that would open the keyboard of a phone.
            else {
              elementOf(asked)
                ?.querySelector<HTMLElement>("[data-check]")
                ?.focus({ preventScroll: true });
            }
          }}
        />
      ) : null}
    </div>
  );
}

/** The step between the photo and the result: is the text right? */
export function CheckView() {
  const t = useTranslations("check.none");
  const text = useLabelText();
  const notes = usePhotoNotes();
  const photoUrl = usePhotoUrl();

  // The browser has not told us yet.
  if (text === undefined || notes === undefined) return null;
  if (!text) {
    return (
      <PageIntro title={t("title")} body={t("body")}>
        <Button asChild size="large">
          <Link href={site.links.home}>{t("action")}</Link>
        </Button>
      </PageIntro>
    );
  }
  // The key fills the rows again when a new photo has been read.
  return <CheckForm key={text} text={text} notes={notes} photoUrl={photoUrl ?? null} />;
}
