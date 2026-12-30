import type { RecordForm, RecordFormSource } from "@/features/ingredients/records/form";
import type { RecordListItem } from "@/features/ingredients/records/repository";
import { extractInsNumbers } from "@/features/ingredients/ins-number";
import { normalizeName } from "@/features/ingredients/normalize";
import { splitName } from "@/features/ingredients/short-name";
import type { CardRecord } from "../record-card";

export type DraftSource = RecordFormSource & {
  /** Only for this screen, so that a removed source does not mix up the others. */
  key: number;
  /** Another document: all four fields are open. */
  own: boolean;
};

/** The form while somebody writes. */
export type Draft = Omit<RecordForm, "sources"> & {
  sources: DraftSource[];
  /** A name that is typed, but not added yet. It is saved too. */
  typedName: string;
};

export const toDraft = (form: RecordForm): Draft => ({
  ...form,
  sources: form.sources.map((source, key) => ({ ...source, key, own: false })),
  typedName: "",
});

export const isSame = (a: Draft, b: Draft) =>
  JSON.stringify(toRecordForm(a)) === JSON.stringify(toRecordForm(b));

/** What the server gets. */
export function toRecordForm({ typedName, sources, ...draft }: Draft): RecordForm {
  return {
    ...draft,
    names: addName(draft.names, typedName),
    sources: sources.map(({ publisher, title, url, section }) => ({
      publisher,
      title,
      url,
      section,
    })),
  };
}

/** The same name in another spelling is not added twice. */
export function addName(names: string[], typed: string) {
  const name = typed.trim();
  const key = normalizeName(name);
  return !key || names.some((other) => normalizeName(other) === key) ? names : [...names, name];
}

/** The names on labels without the main one. That one is added by itself. */
export function otherNames({ displayName, names, typedName }: Draft) {
  const main = normalizeName(splitName(displayName.trim()).name);
  return addName(names, typedName).filter((name) => normalizeName(name) !== main);
}

/** The card beside the form: what a shopper would read now. */
export function toCard(
  draft: Draft,
  { slug, status, records }: Pick<CardRecord, "slug" | "status"> & { records: RecordListItem[] },
): CardRecord {
  const isAdditive = draft.kind === "ADDITIVE";
  const typedNumber = draft.insNumber.trim();
  return {
    slug,
    status,
    kind: draft.kind,
    displayName: draft.displayName,
    insNumber:
      isAdditive && typedNumber
        ? (extractInsNumbers(typedNumber).numbers[0]?.number ?? typedNumber)
        : null,
    functionalClasses: isAdditive ? draft.functionalClasses : [],
    isAddedSugar: !isAdditive && draft.isAddedSugar,
    allergens: draft.allergens,
    names: otherNames(draft),
    variantOf: records.find((record) => record.slug === draft.variantOf)?.name ?? null,
    explanation: draft.explanation.trim(),
    purpose: draft.purpose.trim() || null,
    caution: draft.caution.trim() || null,
  };
}
