import { additiveClasses, type AdditiveClass } from "@/config/additive-classes";
import { baseNumber, nameKey, sharesAllWords, splitBrackets } from "../names";
import { joinLines, readEntities, readLines } from "../page-text";
import type { Passage } from "../passage";
import { keepForADay, type ReadPage } from "../read-page";

const list =
  "https://codex.fao.org/codex-texts/codex-online-databases/gsfa/food-additives-list";

/** One line of the list. A group, such as "SACCHARINS", has no number. */
export type ListedAdditive = { id: string; name: string; ins: string | null };

export function readAdditives(html: string): ListedAdditive[] {
  const rows = html.matchAll(
    /additiveId=([\da-f-]{36})"[^>]*>\s*([^<]+?)\s*(?:<span[^>]*>\s*\(([^<()]+(?:\([ivx]+\))?)\)\s*<\/span>\s*)?<\/a>/g,
  );
  return [...rows].map(([, id, name, ins]) => ({
    id: id!,
    name: readEntities(name!),
    ins: ins?.trim() ?? null,
  }));
}

/** Codex lists more than 400 additives. A short list means that the page has changed. */
export const loadAdditives = keepForADay(async (read, stop) => {
  const additives = readAdditives(await read(list, stop));
  if (additives.length < 100) throw new Error("The list of Codex has a new form.");
  return additives;
});

export const byName = (additives: ListedAdditive[], name: string) =>
  additives.find((additive) =>
    splitBrackets(additive.name).some((part) => nameKey(part) === nameKey(name)),
  ) ?? null;

/** "Potassium carbonate" and "Potassium hydrogen carbonate" are different things. */
const isOtherSalt = (a: string, b: string) => /hydro(?:gen|xide)/i.test(a) !== /hydro(?:gen|xide)/i.test(b);

/**
 * "420" stands for "420(i)" Sorbitol, because its other form is a syrup of it.
 * "501" stands for nothing, because 501(i) and 501(ii) are different things.
 */
export function byNumber(additives: ListedAdditive[], number: string) {
  const exact = additives.find(({ ins }) => ins === number);
  if (exact) return exact;
  const forms = additives.filter(({ ins }) => ins && baseNumber(ins) === number);
  const [first] = forms;
  const isSame = ({ name }: ListedAdditive) =>
    sharesAllWords(name, first!.name) && !isOtherSalt(name, first!.name);
  return first && forms.every(isSame) ? first : null;
}

/** The forms of a group, for example 960a to 960d for "STEVIOL GLYCOSIDES". */
export const formsOf = (additives: ListedAdditive[], group: ListedAdditive) =>
  additives
    .filter(({ name, ins }) => ins && sharesAllWords(name, group.name))
    .sort((a, b) => a.ins!.localeCompare(b.ins!));

const isClass = (slug: string): slug is AdditiveClass =>
  (additiveClasses as readonly string[]).includes(slug);

/** What the page of one additive says. */
export function readAdditivePage(html: string) {
  const lines = readLines(html);
  const between = (start: RegExp, end: RegExp) => {
    const from = lines.findIndex((line) => start.test(line));
    if (from < 0) return [];
    const length = lines.slice(from + 1).findIndex((line) => end.test(line));
    return lines.slice(from + 1, length < 0 ? from + 1 : from + 1 + length);
  };
  const classNames = between(/^Functional Classes/i, /^Click here|^Download/i);
  return {
    synonyms: between(/^Synonym/i, /^Functional Classes/i).flatMap((line) => line.split(/[,;]\s/)),
    classNames,
    classes: classNames
      .map((name) => name.toLowerCase().replace(/\s+/g, "-"))
      .filter(isClass),
  };
}

export type Additive = Omit<ListedAdditive, "id"> & {
  synonyms: string[];
  classes: AdditiveClass[];
  passage: Passage;
};

/** Reads the page of an additive. Null when it names no job in food. */
export async function readAdditive(
  additives: ListedAdditive[],
  { id, name, ins }: ListedAdditive,
  read: ReadPage,
  stop: AbortSignal,
): Promise<Additive | null> {
  // The page of a group names no jobs, so we read the page of its first form.
  const form = ins ? null : formsOf(additives, { id, name, ins })[0];
  const url = `${list}/food-additive-details?additiveId=${form?.id ?? id}`;
  const { synonyms, classNames, classes } = readAdditivePage(await read(url, stop));
  if (classes.length === 0) return null;
  const title = form ? `${form.name}, INS ${form.ins}` : `${name}, INS ${ins}`;
  return {
    name,
    ins,
    synonyms,
    classes,
    passage: {
      place: "codex",
      source: {
        publisher: "Codex",
        title: "General Standard for Food Additives",
        url,
        section: title,
      },
      text: joinLines([title, `Functional Classes: ${classNames.join(", ")}`]),
      isOnlyAbout: true,
    },
  };
}
