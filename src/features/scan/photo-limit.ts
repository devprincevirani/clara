import { createHmac } from "node:crypto";
import { limits } from "@/config/limits";
import { countAttempt } from "@/lib/attempts";
import { dayOf } from "@/lib/day";
import type { Database } from "@/lib/prisma-client";

/** How many photos shoppers may send in one day. */
export type PhotoLimits = { photosPerVisitor: number; photosPerDay: number };

const settingsId = 1;

export async function loadPhotoLimits(db: Database): Promise<PhotoLimits> {
  const saved = await db.appSettings.findUnique({
    where: { id: settingsId },
    select: { photosPerVisitor: true, photosPerDay: true },
  });
  const { visitor, site } = limits.photosPerDay;
  return saved ?? { photosPerVisitor: visitor, photosPerDay: site };
}

export async function savePhotoLimits(db: Database, values: PhotoLimits) {
  await db.appSettings.upsert({
    where: { id: settingsId },
    create: { id: settingsId, ...values },
    update: values,
  });
}

/** Who sends a photo. "id" is the random number in the cookie. */
export type Visitor = { id: string; address: string };

/** What a shopper hears instead of an answer. */
export type Refusal =
  | { status: "visitorLimit"; max: number }
  | { status: "addressLimit" | "unavailable" };

const minutes = 24 * 60;

/**
 * Counts start again when the day in the key changes. An address is scrambled
 * with a secret and the day, so nobody can read it or follow it to another day.
 */
function keyFor(
  what: "photo" | "list" | "search",
  day: string,
  who: "site" | { secret: string; value: string },
) {
  if (who === "site") return `${what}:${day}:site`;
  const scrambled = createHmac("sha256", who.secret)
    .update(`${day} ${who.value}`)
    .digest("base64url");
  return `${what}:${day}:${scrambled}`;
}

/** The limits, and whether shoppers have sent all photos of today. */
export async function loadPhotoDay(db: Database, now = new Date()) {
  const [limitsNow, sent] = await Promise.all([
    loadPhotoLimits(db),
    db.attemptCount.findUnique({ where: { key: keyFor("photo", dayOf(now), "site") } }),
  ]);
  return { ...limitsNow, isFull: (sent?.count ?? 0) >= limitsNow.photosPerDay };
}

/**
 * Counts one photo before the AI gets it. Returns why it is refused, or null.
 * The site is counted last, so a visitor who is refused does not use up the
 * photos of the others.
 */
export async function countPhoto(
  db: Database,
  secret: string,
  { id, address }: Visitor,
  now = new Date(),
): Promise<Refusal | null> {
  const { photosPerVisitor, photosPerDay, isFull } = await loadPhotoDay(db, now);
  if (isFull) return { status: "unavailable" };

  const day = dayOf(now);
  const count = (who: Parameters<typeof keyFor>[2], max: number) =>
    countAttempt(db, keyFor("photo", day, who), { max, minutes });

  if (!(await count({ secret, value: `visitor ${id}` }, photosPerVisitor))) {
    return { status: "visitorLimit", max: photosPerVisitor };
  }
  const perAddress = photosPerVisitor * limits.visitorsPerAddress;
  if (!(await count({ secret, value: `address ${address}` }, perAddress))) {
    return { status: "addressLimit" };
  }
  return (await count("site", photosPerDay)) ? null : { status: "unavailable" };
}

/**
 * Counts one list with unknown words. False when so many came from this address
 * that somebody may be filling the list of the staff with rubbish.
 */
export function countList(
  db: Database,
  secret: string,
  address: string,
  now = new Date(),
) {
  const key = keyFor("list", dayOf(now), { secret, value: address });
  return countAttempt(db, key, { max: limits.listsPerAddress, minutes });
}

/** Counts one search that a list wants to start. False: enough for today from this address. */
export function countSearchOf(db: Database, secret: string, address: string, now = new Date()) {
  const key = keyFor("search", dayOf(now), { secret, value: address });
  return countAttempt(db, key, { max: limits.searches.perAddress, minutes });
}

/** Counts one search that is about to ask the AI. False: the day is full. */
export async function countSearch(db: Database, now = new Date()) {
  const saved = await db.appSettings.findUnique({
    where: { id: settingsId },
    select: { searchesPerDay: true },
  });
  const max = saved?.searchesPerDay ?? limits.searches.perDay;
  return countAttempt(db, keyFor("search", dayOf(now), "site"), { max, minutes });
}

/** Deletes the counts of days that are over. */
export async function forgetOldCounts(db: Database, now = new Date()) {
  await db.attemptCount.deleteMany({
    where: {
      OR: ["photo:", "list:", "search:"].map((what) => ({ key: { startsWith: what } })),
      startedAt: { lt: new Date(now.getTime() - minutes * 60_000) },
    },
  });
}
