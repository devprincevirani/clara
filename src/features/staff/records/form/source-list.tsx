import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText, Field } from "@/components/ui/field";
import { limits } from "@/config/limits";
import { officialSources } from "@/config/sources";
import type { RecordErrors, RecordProblem } from "@/features/ingredients/records/form";
import type { DraftSource } from "./draft";
import styles from "./form.module.css";
import { OutLink } from "./out-link";

export type SourceDocument = { publisher: string; title: string; url: string };

/** Each additive has its own page there, and a source needs that address. */
const listWithOwnPages = (title: string) =>
  officialSources.find((document) => "ownPages" in document && document.title === title)?.url;

const isAddress = (url: string) => /^https:\/\/\S+$/.test(url);

type SourceListProps = {
  /** The documents that Clara already uses, the most used one first. */
  documents: SourceDocument[];
  value: DraftSource[];
  onChange: (value: DraftSource[]) => void;
  errors: RecordErrors;
};

/** Where the facts come from. Tap a document, then type only the place in it. */
export function SourceList({ documents, value, onChange, errors }: SourceListProps) {
  const t = useTranslations("staff.recordForm");
  const [choosing, setChoosing] = useState(false);
  const list = useRef<HTMLFieldSetElement>(null);
  const isOpen = choosing || value.length === 0;

  /** Waits for the new field, and puts the cursor in it. */
  const focusSoon = (selector: string) =>
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(selector)?.focus());

  function add(document: SourceDocument | null) {
    const key = Math.max(-1, ...value.map((source) => source.key)) + 1;
    const empty = { publisher: "", title: "", url: "" };
    onChange([...value, { ...(document ?? empty), section: "", key, own: document === null }]);
    setChoosing(false);
    focusSoon(`[data-source="${key}"] input`);
  }

  return (
    <fieldset
      ref={list}
      data-wrong={Boolean(errors.sources)}
      aria-describedby={errors.sources ? "sources-error" : undefined}
      className={styles.sources}
    >
      <legend>{t("sources")}</legend>
      <ul>
        {value.map((source, place) => (
          <li key={source.key} data-source={source.key}>
            <SourceFields
              source={source}
              place={place}
              problem={errors[`sources.${place}`] ?? null}
              onChange={(change) =>
                onChange(
                  value.map((other) => (other === source ? { ...source, ...change } : other)),
                )
              }
              onRemove={() => {
                onChange(value.filter((other) => other !== source));
                focusSoon("[data-add]");
              }}
            />
          </li>
        ))}
      </ul>
      {isOpen ? (
        <>
          <p className={styles.hint}>{t("sourcesHint")}</p>
          <div className={styles.documents}>
            {documents.map((document, place) => (
              <button
                key={document.title}
                type="button"
                data-add={place === 0 || undefined}
                disabled={value.length >= limits.record.sources}
                onClick={() => add(document)}
              >
                <b>{document.publisher}</b> <span>{document.title}</span>
              </button>
            ))}
            <button
              type="button"
              disabled={value.length >= limits.record.sources}
              onClick={() => add(null)}
            >
              <b>{t("otherDocument")}</b>
            </button>
          </div>
        </>
      ) : (
        <Button
          variant="secondary"
          data-add
          onClick={() => {
            setChoosing(true);
            focusSoon("[data-add]");
          }}
        >
          <Plus aria-hidden className="size-5" strokeWidth={2.6} />
          {t("addSource")}
        </Button>
      )}
      {errors.sources ? <ErrorText id="sources-error">{t("errors.sources")}</ErrorText> : null}
    </fieldset>
  );
}

type SourceFieldsProps = {
  source: DraftSource;
  place: number;
  problem: RecordProblem | null;
  onChange: (change: Partial<DraftSource>) => void;
  onRemove: () => void;
};

function SourceFields({ source, place, problem, onChange, onRemove }: SourceFieldsProps) {
  const t = useTranslations("staff.recordForm");
  const [changing, setChanging] = useState(false);
  const { publisher, title, url, section, own } = source;
  const listAddress = listWithOwnPages(title);
  const withAddress = own || Boolean(listAddress) || changing || problem === "address";

  /** The error stands at the first field that has it. */
  const wrong = (["publisher", "title", "url", "section"] as const).find((field) => {
    if (problem === "address") return field === "url";
    if (problem === "missing") return field !== "url" && !source[field].trim();
    return problem === "long" && source[field].length > limits.record.sourceText;
  });
  const errorAt = (field: keyof typeof source) => {
    if (field !== wrong || !problem) return null;
    if (problem === "address") return t("errors.address");
    if (problem === "long") return t("errors.sourceLong");
    return field === "section" ? t("errors.place") : t("errors.source");
  };
  const input = (field: "publisher" | "title" | "url" | "section") => ({
    name: `sources.${place}.${field}`,
    error: errorAt(field),
  });

  const placeField = (
    <Field {...input("section")} label={t("place")} hint={t("placeHint")} className={styles.place}>
      {(control) => (
        <input
          {...control}
          autoComplete="off"
          value={section}
          onChange={(event) => onChange({ section: event.target.value })}
        />
      )}
    </Field>
  );

  return (
    <>
      {own ? null : (
        <p className={styles.document}>
          <b>{publisher}</b> {title}
        </p>
      )}
      {own ? null : placeField}
      {own ? (
        <>
          <Field {...input("publisher")} label={t("publisher")}>
            {(control) => (
              <input
                {...control}
                autoComplete="off"
                value={publisher}
                onChange={(event) => onChange({ publisher: event.target.value })}
              />
            )}
          </Field>
          <Field {...input("title")} label={t("documentTitle")}>
            {(control) => (
              <input
                {...control}
                autoComplete="off"
                value={title}
                onChange={(event) => onChange({ title: event.target.value })}
              />
            )}
          </Field>
        </>
      ) : null}
      {withAddress ? (
        <Field
          {...input("url")}
          label={listAddress ? t("ownPage") : t("address")}
          hint={
            listAddress ? (
              <>
                {t("ownPageHint")}{" "}
                <OutLink href={listAddress}>{t("openList")}</OutLink>
              </>
            ) : (
              t("addressHint")
            )
          }
        >
          {(control) => (
            <input
              {...control}
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              value={url}
              onChange={(event) => onChange({ url: event.target.value })}
            />
          )}
        </Field>
      ) : null}
      {own ? placeField : null}
      <p className={styles.sourceLinks}>
        {isAddress(url) ? <OutLink href={url}>{t("open")}</OutLink> : null}
        {withAddress ? null : (
          <button type="button" onClick={() => setChanging(true)}>
            {t("changeAddress")}
          </button>
        )}
        <button type="button" onClick={onRemove}>
          {t("removeSource")}
        </button>
      </p>
    </>
  );
}
