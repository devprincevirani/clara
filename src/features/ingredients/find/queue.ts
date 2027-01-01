import { limits } from "@/config/limits";
import type { Database } from "@/lib/prisma-client";
import type { Lookups } from "../build-result";
import type { UnknownName } from "../unknown-names";

const minute = 60_000;
const day = 24 * 60 * minute;

const later = (now: Date, ms: number) => new Date(now.getTime() + ms);

/** What goes to the official websites. A sentence or an address is no ingredient. */
const looksSearchable = ({ sample }: UnknownName) =>
  /^[\p{L}\p{M}\p{N}\s()'’.,&/+-]{3,80}$/u.test(sample) && sample.split(/\s+/).length <= 6;

/**
 * Takes the names that Clara may look up now. The database gives each name to one
 * request only, so two shoppers at the same moment cause one search.
 */
export async function claimSearches(
  db: Database,
  names: UnknownName[],
  /** Counts one more search for this shopper. False: not today. */
  mayStart: () => Promise<boolean>,
  now = new Date(),
): Promise<UnknownName[]> {
  const isDue = { status: "NEW", searchAgainAt: { lte: now } } as const;
  const wanted = names.filter(looksSearchable);
  const due = await db.unknownIngredient.findMany({
    where: { normalized: { in: wanted.map(({ normalized }) => normalized) }, ...isDue },
    select: { normalized: true },
  });
  const isFree = new Set(due.map(({ normalized }) => normalized));

  const claimed: UnknownName[] = [];
  for (const name of wanted) {
    if (claimed.length === limits.searches.perList) break;
    if (!isFree.has(name.normalized)) continue;
    if (!(await mayStart())) break;
    const { count } = await db.unknownIngredient.updateMany({
      where: { normalized: name.normalized, ...isDue },
      data: {
        isSearching: true,
        searchAgainAt: later(now, limits.searches.seconds * 2000),
      },
    });
    if (count > 0) claimed.push(name);
  }
  return claimed;
}

/** How a search ended, and when Clara may look again. */
export type SearchEnd =
  | "found"
  | "nothing"
  /** Nothing, but a source did not answer. */
  | "nothingYet"
  /** The platform wants us to wait a moment. */
  | "busy"
  | "failed"
  /** The searches of this day are used up. */
  | "dayFull"
  /** There was no time left to start it. */
  | "notStarted";

const waits = {
  nothing: 30 * day,
  nothingYet: day,
  busy: 2 * minute,
  failed: 60 * minute,
  dayFull: 6 * 60 * minute,
  notStarted: 0,
};

export async function endSearch(
  db: Database,
  normalized: string,
  end: SearchEnd,
  now = new Date(),
) {
  await db.unknownIngredient.updateMany({
    where: { normalized, isSearching: true },
    data: {
      isSearching: false,
      // After a record is removed, only a person brings it back.
      searchAgainAt: end === "found" ? null : later(now, waits[end]),
      ...(end === "found" ? { searchedAt: null } : {}),
      ...(end === "nothing" || end === "nothingYet" ? { searchedAt: now } : {}),
    },
  });
}

/** What the result says about the names that we do not know. */
export async function loadLookups(
  db: Database,
  names: UnknownName[],
  now = new Date(),
): Promise<Lookups> {
  const rows = await db.unknownIngredient.findMany({
    where: { normalized: { in: names.map(({ normalized }) => normalized) } },
    select: { normalized: true, isSearching: true, searchAgainAt: true, searchedAt: true },
  });
  const pick = (test: (row: (typeof rows)[number]) => boolean) =>
    new Set(rows.filter(test).map(({ normalized }) => normalized));
  return {
    // A search that stopped in the middle does not count for ever.
    looking: pick((row) => row.isSearching && row.searchAgainAt !== null && row.searchAgainAt > now),
    searched: pick((row) => row.searchedAt !== null),
  };
}
