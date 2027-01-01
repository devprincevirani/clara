import { publicFetch } from "@/lib/public-fetch";

/** Reads an official page. Tests give their own, so that they need no internet. */
export type ReadPage = (url: string, stop: AbortSignal) => Promise<string>;

/** Longest wait for one page, and the largest page that we read. */
const seconds = 12;
const mostBytes = 3_000_000;

/** "standIn" is the address of the pretend pages in the browser tests. */
export const createReadPage =
  (standIn?: string): ReadPage =>
  async (url, stop) => {
    const address = standIn ? `${standIn}/${url.replace("https://", "")}` : url;
    const response = await (standIn ? fetch : publicFetch)(address, {
      // Says honestly that a program asks, and nothing about who uses it.
      headers: { "User-Agent": "Mozilla/5.0 (compatible; ingredient-lookup/1.0)" },
      signal: AbortSignal.any([stop, AbortSignal.timeout(seconds * 1000)]),
    });
    if (!response.ok || !response.body) throw new Error(`Status ${response.status}`);

    const parts: Uint8Array[] = [];
    let size = 0;
    for await (const part of response.body as unknown as AsyncIterable<Uint8Array>) {
      size += part.length;
      if (size > mostBytes) throw new Error("The page is too large.");
      parts.push(part);
    }
    return Buffer.concat(parts).toString("utf8");
  };

const day = 24 * 60 * 60 * 1000;

/**
 * Keeps a list for a day, such as all additives of Codex. It is read again after
 * a restart, and after a failure.
 */
export function keepForADay<T>(load: (read: ReadPage, stop: AbortSignal) => Promise<T>) {
  const kept = new WeakMap<ReadPage, { at: number; value: T }>();
  return async (read: ReadPage, stop: AbortSignal) => {
    const last = kept.get(read);
    if (last && Date.now() - last.at < day) return last.value;
    const value = await load(read, stop);
    kept.set(read, { at: Date.now(), value });
    return value;
  };
}
