import type { RecordListItem } from "@/features/ingredients/records/repository";

/**
 * What comes after this record and before it. Only records that are not checked
 * count, and after the last one it goes on with the first.
 */
export function reviewOrder<Item extends Pick<RecordListItem, "slug" | "status">>(
  records: Item[],
  slug: string,
) {
  const place = records.findIndex((record) => record.slug === slug);
  const waiting = [
    ...records.slice(place + 1),
    ...records.slice(0, Math.max(place, 0)),
  ].filter(({ status }) => status !== "VERIFIED");

  return {
    waiting,
    next: waiting[0]?.slug ?? null,
    previous: waiting.at(-1)?.slug ?? null,
    checked: records.filter(({ status }) => status === "VERIFIED").length,
    total: records.length,
  };
}
