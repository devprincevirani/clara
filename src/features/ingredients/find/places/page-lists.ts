import type { LookupPlaceId } from "@/config/lookup-places";
import { nameKey, splitBrackets } from "../names";
import { joinLines, readEntities, readLines } from "../page-text";
import type { Passage } from "../passage";
import { keepForADay, type ReadPage } from "../read-page";

type Link = { url: string; title: string };

/** A website with one list of all its pages. We search the titles ourselves. */
type PageList = {
  place: LookupPlaceId;
  publisher: string;
  title: string;
  load: ReturnType<typeof keepForADay<Link[]>>;
};

const keepLinks = (list: string, readLinks: (text: string) => Link[]) =>
  keepForADay(async (read, stop) => {
    const links = readLinks(await read(list, stop));
    if (links.length < 20) throw new Error(`The list has a new form: ${list}`);
    return links;
  });

const readAnchors = (site: string, path: RegExp) => (html: string) =>
  [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)]
    .map(([, address, text]) => ({
      url: new URL(address!, site),
      title: readLines(text!).join(" "),
    }))
    .filter(({ url }) => url.origin === site && path.test(url.pathname))
    .map(({ url, title }) => ({ url: url.href, title }));

/** FSANZ has no list with titles, but the addresses of its pages are titles. */
function readSitemap(xml: string) {
  return [...xml.matchAll(/<loc>\s*(https:\/\/www\.foodstandards\.gov\.au\/consumer\/[^<\s]+)/g)].map(
    ([, address]) => {
      const last = decodeURIComponent(readEntities(address!).split("/").at(-1)!);
      // "Steviol-glycosides-(960)-(intense-sweetener)": only the first part is the name.
      const title = last.replace(/-?\([^)]*\)/g, "").replaceAll("-", " ").trim();
      return { url: address!, title };
    },
  );
}

const lists: PageList[] = [
  {
    place: "fsanz",
    publisher: "FSANZ",
    title: "Food Standards Australia New Zealand",
    load: keepLinks("https://www.foodstandards.gov.au/sitemap.xml", readSitemap),
  },
  {
    place: "efsa",
    publisher: "EFSA",
    title: "European Food Safety Authority, topics",
    load: keepLinks(
      "https://www.efsa.europa.eu/en/topics",
      readAnchors("https://www.efsa.europa.eu", /^\/en\/topics\/topic\//),
    ),
  },
  {
    place: "nccih",
    publisher: "NCCIH",
    title: "Herbs at a Glance",
    load: keepLinks(
      "https://www.nccih.nih.gov/health/herbsataglance",
      readAnchors("https://www.nccih.nih.gov", /^\/health\/[a-z\d-]+$/),
    ),
  },
];

/** One function for each website. It gives the page that has the ingredient as its title. */
export const pageLists = lists.map(({ place, publisher, title, load }) => ({
  place,
  async find(names: string[], read: ReadPage, stop: AbortSignal): Promise<Passage[]> {
    const wanted = new Set(names.map(nameKey));
    const link = (await load(read, stop)).find((link) =>
      [...splitBrackets(link.title), ...link.title.split(/\s+and\s+/i)].some((part) =>
        wanted.has(nameKey(part)),
      ),
    );
    if (!link) return [];
    const text = joinLines(readLines(await read(link.url, stop)));
    return [
      {
        place,
        source: { publisher, title, url: link.url, section: link.title },
        text,
        isOnlyAbout: true,
      },
    ];
  },
}));
