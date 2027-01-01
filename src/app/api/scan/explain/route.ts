import { after } from "next/server";
import { z } from "zod";
import { exampleLabel } from "@/config/example-label";
import { limits } from "@/config/limits";
import { explainMatched, matchText } from "@/features/ingredients/explain-label";
import { claimSearches } from "@/features/ingredients/find/queue";
import { canSearch, runSearches } from "@/features/ingredients/find/run-searches";
import { saveUnknownNames } from "@/features/ingredients/repository";
import type { UnknownName } from "@/features/ingredients/unknown-names";
import { countList, countSearchOf, forgetOldCounts } from "@/features/scan/photo-limit";
import { addressOf } from "@/features/scan/visitor";
import { routing } from "@/i18n/routing";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

/** Seconds. The searches go on after the shopper has the answer. */
export const maxDuration = 60;

const requestSchema = z.object({
  text: z.string().trim().min(1).max(limits.labelText),
  locale: z.enum(routing.locales),
  /** The page asks once more, to see what a search has found. Nothing new starts. */
  again: z.boolean().default(false),
});

/** Room for the JSON around the text, and for letters that need more bytes. */
const largestBody = limits.labelText * 6 + 1000;

function readJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

/**
 * Notes the names that we do not know, and takes the ones that this request looks
 * up. A failure here never costs the shopper the result.
 */
async function noteUnknown(request: Request, names: UnknownName[]) {
  if (names.length === 0) return [];
  const address = addressOf(request.headers);
  try {
    if (!(await countList(db, env.AUTH_SECRET, address))) return [];
    await saveUnknownNames(db, names);
    if (!(await canSearch())) return [];
    return await claimSearches(db, names, () => countSearchOf(db, env.AUTH_SECRET, address));
  } catch {
    console.error("Could not save unknown ingredient names.");
    return [];
  }
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > largestBody) {
    return Response.json({ error: "too-large" }, { status: 413 });
  }
  const input = requestSchema.safeParse(readJson(await request.text()));
  if (!input.success) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const { text, locale, again } = input.data;
  const matched = await matchText(db, text);
  // Our own example would only make the counts wrong.
  const isNew = !again && text !== exampleLabel;
  const searches = isNew ? await noteUnknown(request, matched.unknown) : [];
  const result = await explainMatched(db, matched, locale);

  // The shopper does not wait for this, and a failure does not affect them.
  if (isNew) {
    after(async () => {
      try {
        await runSearches(searches);
        await forgetOldCounts(db);
      } catch {
        console.error("Could not look up unknown ingredients.");
      }
    });
  }

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
