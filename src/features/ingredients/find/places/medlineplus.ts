import { forMentions, mentions, nameKey } from "../names";
import { joinLines, readEntities, readLines } from "../page-text";
import type { Passage } from "../passage";
import type { ReadPage } from "../read-page";

const search = "https://wsearch.nlm.nih.gov/ws/query?db=healthTopics&retmax=5&term=";

/**
 * The health topics whose title names the ingredient, such as "Caffeine", or
 * "Lactose intolerance" for lactose. Others only name it somewhere in the text.
 */
export async function findInMedlinePlus(
  names: string[],
  read: ReadPage,
  stop: AbortSignal,
): Promise<Passage[]> {
  const answers = await Promise.all(
    names.map((name) => read(search + encodeURIComponent(`"${name}"`), stop)),
  );
  const found = new Map<string, Passage>();
  for (const [, url, document] of answers
    .join("")
    .matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const contents = (wanted: string) =>
      [...document!.matchAll(/<content name="([^"]+)">([\s\S]*?)<\/content>/g)]
        .filter(([, kind]) => kind === wanted)
        .map(([, , text]) => readEntities(text!));
    const titles = [...contents("title"), ...contents("altTitle")].map((html) =>
      readLines(html).join(" "),
    );
    const title = titles[0];
    const isNamed = names.some((name) =>
      titles.some((each) => mentions(forMentions(each), name)),
    );
    if (!title || !isNamed || !url!.startsWith("https://medlineplus.gov/")) continue;
    found.set(url!, {
      place: "medlineplus",
      source: { publisher: "MedlinePlus", title: "Health topics", url: url!, section: title },
      text: joinLines(contents("FullSummary").flatMap(readLines)),
      isOnlyAbout: names.some((name) => nameKey(name) === nameKey(title)),
    });
  }
  return [...found.values()].slice(0, 2);
}
