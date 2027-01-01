import { after } from "next/server";
import { z } from "zod";
import { exampleLabel } from "@/config/example-label";
import { limits } from "@/config/limits";
import { explainLabel } from "@/features/ingredients/explain-label";
import { saveUnknownNames } from "@/features/ingredients/repository";
import { countList, forgetOldCounts } from "@/features/scan/photo-limit";
import { addressOf } from "@/features/scan/visitor";
import { routing } from "@/i18n/routing";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

const requestSchema = z.object({
  text: z.string().trim().min(1).max(limits.labelText),
  locale: z.enum(routing.locales),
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

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > largestBody) {
    return Response.json({ error: "too-large" }, { status: 413 });
  }
  const input = requestSchema.safeParse(readJson(await request.text()));
  if (!input.success) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  const { text, locale } = input.data;
  const { result, unknown } = await explainLabel(db, text, locale);

  // The shopper does not wait for this, and a failure does not affect them.
  after(async () => {
    // Our own example would only make the counts wrong.
    if (text === exampleLabel) return;
    try {
      const mayNote =
        unknown.length > 0 &&
        (await countList(db, env.AUTH_SECRET, addressOf(request.headers)));
      if (mayNote) await saveUnknownNames(db, unknown);
      await forgetOldCounts(db);
    } catch {
      console.error("Could not save unknown ingredient names.");
    }
  });

  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
