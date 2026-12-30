import { isCloseSpelling } from "@/features/ingredients/close-spelling";
import { normalizeName } from "@/features/ingredients/normalize";

/** What a search needs to know about a record. */
type Named = {
  /** What shoppers see, for example "Refined wheat flour (maida)". */
  name: string;
  /** Every other name on labels. */
  names: string[];
  insNumber: string | null;
};

const allNames = ({ name, names, insNumber }: Named) => [
  name,
  ...names,
  ...(insNumber ? [`INS ${insNumber}`] : []),
];

/** The words that say something. "of" and "ins" are in too many names. */
const longWords = (name: string) => name.split(" ").filter((word) => word.length > 3);

/** How near two normalized names are. 0: they have nothing in common. */
function nearness(word: string, name: string) {
  if (isCloseSpelling(word, name)) return 3;
  if (` ${name} `.includes(` ${word} `) || ` ${word} `.includes(` ${name} `)) return 2;
  const other = longWords(name);
  const mine = longWords(word);
  const same = mine.filter((one) => other.includes(one)).length;
  return same / Math.max(mine.length, other.length, 1);
}

/**
 * The records with a name that looks like this word, the nearest one first.
 * Only a help for the eye: "Sunflower lecithin" looks like "Soy lecithin".
 */
export function similarRecords<T extends Named>(word: string, records: T[], most = 6): T[] {
  const wanted = normalizeName(word);
  return records
    .map((record) => ({
      record,
      near: Math.max(...allNames(record).map((name) => nearness(wanted, normalizeName(name)))),
    }))
    .filter(({ near }) => near > 0)
    .sort((a, b) => b.near - a.near)
    .slice(0, most)
    .map(({ record }) => record);
}

/**
 * The records that have every typed word in one of their names. "by" is the
 * other name that was found, when the name on the tile does not say it.
 */
export function searchRecords<T extends Named>(text: string, records: T[]) {
  const words = normalizeName(text).split(" ").filter(Boolean);
  const has = (name: string) => {
    const normalized = normalizeName(name);
    return words.every((word) => normalized.includes(word));
  };
  return records.flatMap((record) => {
    const found = allNames(record).find(has);
    if (found === undefined) return [];
    return [{ record, by: found === record.name ? null : found }];
  });
}
