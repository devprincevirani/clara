"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import {
  startTransition,
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { ErrorText, Field } from "@/components/ui/field";
import { RadioCards } from "@/components/ui/radio-cards";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { verdictWords } from "@/config/wording";
import { saveRecord, type SaveState } from "@/features/ingredients/records/actions";
import type { RecordErrors, RecordForm as Form } from "@/features/ingredients/records/form";
import type { RecordListItem } from "@/features/ingredients/records/repository";
import { normalizeName } from "@/features/ingredients/normalize";
import { splitName } from "@/features/ingredients/short-name";
import { useReady } from "@/lib/use-ready";
import { RecordCard } from "../record-card";
import { useReview } from "../review-provider";
import { AllergenChoice } from "./allergen-choice";
import { addName, isSame, otherNames, toCard, toDraft, toRecordForm, type Draft } from "./draft";
import styles from "./form.module.css";
import { JobChoice } from "./job-choice";
import { NameChips } from "./name-chips";
import { OutLink } from "./out-link";
import { SourceList, type SourceDocument } from "./source-list";
import { useUnsaved } from "@/lib/use-unsaved";

type Answer = Exclude<SaveState, { status: "saved" }> | { status: "failed" };
type Taken = Extract<Answer, { status: "taken" }>;

type RecordFormProps = {
  title: string;
  /** What the person came from, for example the word on a label. */
  intro: ReactNode;
  initial: Form;
  /** The stored record, when this is a change. */
  opened: { slug: string; version: string; isChecked: boolean } | null;
  /** The record is for a word that Clara did not know. */
  forWord: boolean;
  documents: SourceDocument[];
  records: RecordListItem[];
  /** Removing the record, for people who may do that. */
  remove: ReactNode;
};

/** Writes a new record or changes one. The card beside it grows while you type. */
export function RecordForm(props: RecordFormProps) {
  const { opened, forWord, documents, records } = props;
  const t = useTranslations("staff.recordForm");
  const router = useRouter();
  const ready = useReady();
  const { setNews, setStep, hasWritten } = useReview();
  const [first] = useState(() => toDraft(props.initial));
  const [draft, setDraft] = useState(first);
  /** The version this person has read. A newer one is never taken silently. */
  const [read] = useState(opened);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [errors, setErrors] = useState<RecordErrors>({});
  const [taken, setTaken] = useState<(Taken & { at: keyof Form }) | null>(null);
  const [saving, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const preview = useRef<HTMLDivElement>(null);

  const unsaved = !isSame(first, draft);
  useUnsaved(unsaved, t("leave"));

  const { name: main } = splitName(draft.displayName.trim());
  const isAdditive = draft.kind === "ADDITIVE";

  /** Changes a field, and its old error goes away. */
  function set<Name extends keyof Draft>(field: Name, value: Draft[Name]) {
    const at = field === "typedName" ? "names" : field;
    setDraft((before) => ({ ...before, [field]: value }));
    setErrors((before) =>
      Object.fromEntries(
        // "sources.0" belongs to the sources.
        Object.entries(before).filter(([key]) => key.split(".")[0] !== at),
      ),
    );
    if (taken?.at === at) setTaken(null);
  }

  function whereTaken({ what, value }: Taken): keyof Form {
    if (what === "number") return isAdditive && draft.insNumber.trim() ? "insNumber" : "names";
    return normalizeName(value) === normalizeName(main) ? "displayName" : "names";
  }

  function save(version: { slug: string; version: string } | null) {
    if (saving) return;
    const base = version && { slug: version.slug, version: version.version };
    startSaving(async () => {
      let next: SaveState | Answer;
      try {
        next = await saveRecord(toRecordForm(draft), base);
      } catch (error) {
        unstable_rethrow(error);
        next = { status: "failed" };
      }
      if (next.status === "saved") {
        const { slug, changed } = next;
        hasWritten();
        return startTransition(() => {
          setStep(null);
          setNews({ what: changed ? "saved" : "same", slug });
          router.replace(
            forWord ? `${site.links.unknownWords}?written=${slug}` : site.links.record(slug),
          );
        });
      }
      const failed = next;
      startTransition(() => {
        setAnswer(failed);
        setErrors(failed.status === "wrong" ? failed.errors : {});
        setTaken(failed.status === "taken" ? { ...failed, at: whereTaken(failed) } : null);
        // Loads the newer version, so that it can be compared and replaced.
        if (failed.status === "changed") router.refresh();
      });
    });
  }

  // Goes to the first field with an error, or to the message above the button.
  useEffect(() => {
    if (!answer) return;
    const wrong = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [data-wrong="true"] :is(input, button), [data-message]',
    );
    wrong?.focus({ preventScroll: true });
    if (wrong && !wrong.matches("[data-message]")) wrong.scrollIntoView({ block: "center" });
  }, [answer]);

  // The card stays in sight. A long one stays with its lower end.
  useEffect(() => {
    const card = preview.current;
    if (!card) return;
    const watcher = new ResizeObserver(() =>
      card.style.setProperty("--high", `${card.offsetHeight}px`),
    );
    watcher.observe(card);
    return () => watcher.disconnect();
  }, []);

  const max = limits.record;
  const takenText =
    taken && t(`taken.${taken.what}`, { value: taken.value, by: taken.by });
  const errorOf = (field: keyof Form) => {
    if (taken?.at === field) return takenText;
    const problem = errors[field];
    if (!problem) return null;
    switch (field) {
      case "displayName":
        return t(`errors.displayName.${problem === "long" ? "long" : "missing"}`, max);
      case "explanation":
      case "purpose":
      case "caution":
        if (problem === "missing") return t("errors.explanation");
        if (problem === "long") return t("errors.long", max);
        return t("errors.verdict", { word: verdictWords.exec(draft[field])?.[0] ?? "" });
      case "names":
        return t("errors.names", max);
      case "kind":
      case "insNumber":
      case "functionalClasses":
      case "sources":
        return t(`errors.${field}`);
      default:
        return t("errors.wrong");
    }
  };

  /** The record that has this name already. It opens beside the form. */
  const other = taken && records.find(({ name }) => name === taken.by);
  const otherRecord = (field: keyof Form) =>
    other && taken.at === field ? (
      <p>
        <OutLink href={site.links.record(other.slug)}>
          {t("taken.open", { by: taken.by })}
        </OutLink>
      </p>
    ) : null;

  const text = (field: "explanation" | "purpose" | "caution") => (
    <Field name={field} label={t(field)} hint={t(`${field}Hint`)} error={errorOf(field)}>
      {(control) => (
        <textarea
          {...control}
          rows={field === "explanation" ? 3 : 2}
          value={draft[field]}
          onChange={(event) => set(field, event.target.value)}
        />
      )}
    </Field>
  );

  const generals = records.filter(
    ({ slug, isVariant }) => slug !== opened?.slug && (!isVariant || slug === draft.variantOf),
  );
  const back = opened
    ? site.links.record(opened.slug)
    : forWord
      ? site.links.unknownWords
      : site.links.staff;

  return (
    <div data-night-page className={styles.screen}>
      <div className={`day ${styles.sheet}`}>
        <form
          ref={form}
          noValidate
          className={styles.fields}
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            save(read);
          }}
        >
          <div>
            <h1 className="text-heading">{props.title}</h1>
            {props.intro}
          </div>

          {/* Text that is typed before our code runs would be lost. */}
          <fieldset role="none" disabled={!ready} className={styles.all}>
            <div
              className={styles.name}
              style={{ "--length": Math.max(draft.displayName.length, 1) } as CSSProperties}
            >
              <Field
                name="displayName"
                label={t("name")}
                hint={t("nameHint")}
                error={errorOf("displayName")}
              >
                {(control) => (
                  <input
                    {...control}
                    autoComplete="off"
                    value={draft.displayName}
                    onChange={(event) => set("displayName", event.target.value)}
                  />
                )}
              </Field>
              {otherRecord("displayName")}
            </div>

            <RadioCards
              name="kind"
              legend={t("kind")}
              value={draft.kind}
              onChange={(kind) => set("kind", kind)}
              error={errorOf("kind")}
              options={(["FOOD", "ADDITIVE"] as const).map((value) => ({
                value,
                label: t(`kinds.${value}`),
                hint: t(`kindHints.${value}`),
              }))}
            />

            {text("explanation")}
            {text("purpose")}
            {text("caution")}

            <AllergenChoice
              value={draft.allergens}
              onChange={(allergens) => set("allergens", allergens)}
            />

            {draft.kind === "FOOD" ? (
              <fieldset>
                <legend>{t("sugar")}</legend>
                <label className={styles.sugar}>
                  <input
                    type="checkbox"
                    checked={draft.isAddedSugar}
                    onChange={(event) => set("isAddedSugar", event.target.checked)}
                  />
                  <span>
                    <Check aria-hidden strokeWidth={3.5} />
                  </span>
                  {t("sugarYes")}
                </label>
              </fieldset>
            ) : null}

            {isAdditive ? (
              <>
                <div>
                  <Field
                    name="insNumber"
                    label={t("insNumber")}
                    hint={t("insNumberHint")}
                    error={errorOf("insNumber")}
                    className={styles.number}
                  >
                    {(control) => (
                      <input
                        {...control}
                        autoComplete="off"
                        autoCapitalize="none"
                        value={draft.insNumber}
                        onChange={(event) => set("insNumber", event.target.value)}
                      />
                    )}
                  </Field>
                  {otherRecord("insNumber")}
                </div>
                <JobChoice
                  value={draft.functionalClasses}
                  onChange={(jobs) => set("functionalClasses", jobs)}
                  error={errorOf("functionalClasses")}
                />
              </>
            ) : null}

            <NameChips
              main={main}
              names={otherNames({ ...draft, typedName: "" })}
              typed={draft.typedName}
              onType={(typed) => set("typedName", typed)}
              onAdd={() => {
                set("names", addName(draft.names, draft.typedName));
                set("typedName", "");
              }}
              onRemove={(name) =>
                set(
                  "names",
                  draft.names.filter((one) => one !== name),
                )
              }
              error={errorOf("names")}
              more={otherRecord("names")}
            />

            <details className={styles.variant} open={first.variantOf !== null}>
              <summary>{t("variantOf")}</summary>
              <Field name="variantOf" label={t("variantOfLabel")} hint={t("variantOfHint")}>
                {(control) => (
                  <select
                    {...control}
                    value={draft.variantOf ?? ""}
                    onChange={(event) => set("variantOf", event.target.value || null)}
                  >
                    <option value="">{t("variantOfNone")}</option>
                    {generals.map(({ slug, displayName }) => (
                      <option key={slug} value={slug}>
                        {displayName}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </details>

            <SourceList
              documents={documents}
              value={draft.sources}
              onChange={(sources) => set("sources", sources)}
              errors={errors}
            />

            <div data-bottom-bar className={styles.save}>
              {answer ? (
                <Message
                  answer={answer}
                  hasFormError={Boolean(errors.form)}
                  opened={opened}
                  onSave={save}
                />
              ) : null}
              {opened?.isChecked && unsaved ? <p>{t("checkAgain")}</p> : null}
              <div>
                <Button
                  type="submit"
                  size="large"
                  aria-disabled={saving || undefined}
                >
                  {t(saving ? "pending" : "submit")}
                </Button>
                <Button asChild variant="secondary" size="large">
                  <Link href={back}>{t("cancel")}</Link>
                </Button>
              </div>
            </div>
          </fieldset>
        </form>
        {props.remove}
      </div>

      <section aria-labelledby="preview" className={styles.preview}>
        <div ref={preview}>
          <h2 id="preview" className="text-heading">
            {t("preview")}
          </h2>
          <RecordCard
            record={toCard(draft, {
              slug: opened?.slug ?? null,
              status: opened?.isChecked && !unsaved ? "VERIFIED" : "UNVERIFIED",
              records,
            })}
            heading="h3"
            forShoppers
          />
        </div>
      </section>
    </div>
  );
}

type MessageProps = {
  answer: Answer;
  hasFormError: boolean;
  opened: RecordFormProps["opened"];
  onSave: (opened: RecordFormProps["opened"]) => void;
};

/** What stopped the whole record. Errors of one field stand at that field. */
function Message({ answer, hasFormError, opened, onSave }: MessageProps) {
  const t = useTranslations("staff.recordForm");
  if (answer.status === "failed" || (answer.status === "wrong" && hasFormError)) {
    return (
      <div data-message tabIndex={-1}>
        <ErrorText>{t(answer.status === "failed" ? "errors.failed" : "errors.wrong")}</ErrorText>
      </div>
    );
  }
  if (answer.status !== "changed" && answer.status !== "missing") return null;

  return (
    <div data-message tabIndex={-1}>
      <ErrorText>{t(`${answer.status}.body`)}</ErrorText>
      <p>
        {answer.status === "changed" && opened ? (
          <OutLink href={site.links.record(opened.slug)}>
            {t("changed.open")}
          </OutLink>
        ) : null}
        <button
          type="button"
          className={styles.out}
          onClick={() => onSave(answer.status === "changed" ? opened : null)}
        >
          {t(`${answer.status}.save`)}
        </button>
      </p>
    </div>
  );
}
