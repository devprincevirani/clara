import { site } from "@/config/site";

// This form of English writes the date as in "2026-12-31".
const format = new Intl.DateTimeFormat("en-CA", {
  timeZone: site.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The date in the time zone of the site, for example "2026-12-31". */
export const dayOf = (time: Date) => format.format(time);

/** The last days up to today, the oldest first. */
export function lastDays(count: number, now: Date) {
  const today = Date.parse(dayOf(now));
  return Array.from({ length: count }, (_, index) =>
    new Date(today - (count - 1 - index) * 86_400_000).toISOString().slice(0, 10),
  );
}
