import { forMentions, mentions } from "../names";
import type { Passage } from "../passage";

/** Most pages of FSSAI that the AI reads for one ingredient. */
const mostPages = 3;

/** Words of a warning, as in "Not recommended for children". */
const warning = /not recommended|laxative|warning|caution|unsuitable|not to exceed|shall not be given/;
/** Words that say what something is, as in "Whey powders are milk products". */
const meaning = /^\W*(?:\w+ ){0,3}(?:means|mean|is a|is an|is the|are|shall be the|obtained|prepared)\b/;

type Document = { title: string; url: string };
type Page = { document: number; page: number; text: string; prepared: string };

let pages: Promise<{ documents: Document[]; pages: Page[] }> | undefined;

/** The file is large, so it is read when the first search needs it. */
const loadPages = () =>
  (pages ??= import("./fssai-pages.json").then(({ default: file }) => ({
    documents: file.documents,
    pages: file.pages.map((page) => ({ ...page, prepared: forMentions(page.text) })),
  })));

/**
 * How much a page tells about the ingredient. Most pages only name it in a table
 * of amounts, and they get no point.
 */
function worth(text: string, name: string) {
  const lower = text.toLowerCase();
  const word = name.toLowerCase();
  let points = 0;
  for (let at = lower.indexOf(word); at >= 0; at = lower.indexOf(word, at + 1)) {
    if (warning.test(lower.slice(Math.max(0, at - 300), at + 400))) points += 2;
    if (meaning.test(lower.slice(at + word.length, at + word.length + 60))) points += 3;
  }
  return points;
}

/** Searches the text of the documents, which "npm run fssai" has saved. */
export async function findInFssai(names: string[]): Promise<Passage[]> {
  const { documents, pages } = await loadPages();
  return pages
    .filter(({ prepared }) => names.some((name) => mentions(prepared, name)))
    .map((page) => ({
      ...page,
      points: Math.max(...names.map((name) => worth(page.text, name))),
    }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, mostPages)
    .map(({ document, page, text }) => {
      const { title, url } = documents[document]!;
      return {
        place: "fssai",
        source: {
          publisher: "FSSAI",
          title,
          url: `${url}#page=${page}`,
          section: `page ${page}`,
        },
        text,
        isOnlyAbout: false,
      };
    });
}
