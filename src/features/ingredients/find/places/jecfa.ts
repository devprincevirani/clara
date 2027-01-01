import { z } from "zod";
import { nameKey } from "../names";
import { readLines } from "../page-text";
import type { ReadPage } from "../read-page";
import type { FactSource } from "../../result";

const site = "https://apps.who.int/food-additives-contaminants-jecfa-database";

const resultsSchema = z.array(z.looseObject({ Id: z.number(), Name: z.string() }));

/** How much a day, as the experts of WHO and FAO decided. */
export type Limit = {
  /** Null: they saw no need for a number. */
  mgPerKg: number | null;
  /** The limit counts for several additives together. */
  isForGroup: boolean;
  quote: string;
  source: FactSource;
};

export type Evaluation = {
  name: string;
  synonyms: string[];
  /** Every INS number on the page. */
  numbers: string[];
  limit: Limit | null;
};

export function readEvaluation(html: string, url: string): Evaluation {
  const lines = readLines(html);
  const text = lines.join("\n");
  const after = (title: string) => {
    const at = lines.indexOf(title);
    return at < 0 ? "" : (lines[at + 1] ?? "");
  };
  const overview = lines[lines.findIndex((line) => line === "Overview") - 1];
  const name = (/^(Print|Share)/.test(overview ?? "") ? undefined : overview) ?? "";

  // The newest decision is the first one on the page.
  const [, year, decision = ""] =
    text.match(/Evaluation year:\s*(\d{4})\s*([\s\S]*?)(?=Evaluation year:|Previous Years:|$)/) ?? [];
  const adi = decision.match(/ADI:\s*(.+)/)?.[1]?.trim() ?? "";
  const comments = decision.match(/Comments:\s*([\s\S]*?)(?=\n?Meeting:|$)/)?.[1] ?? "";
  const amount = adi.match(/^0\s*[-–]\s*(\d+(?:\.\d+)?)\s*mg\/kg\s*bw$/i)?.[1];
  const hasNoNumber = /^not (specified|limited)$/i.test(adi);
  // A number for something else, as in "expressed as steviol", would mislead.
  const isForOther = /expressed as|calculated as/i.test(`${adi} ${comments}`);

  return {
    name,
    synonyms: after("Synonyms").split(/;\s*/).filter(Boolean),
    numbers: after("INS").match(/\d{3,4}[a-z]?(?:\([ivx]+\))?/g) ?? [],
    limit:
      year && !isForOther && (amount || hasNoNumber)
        ? {
            mgPerKg: amount ? Number(amount) : null,
            isForGroup: /group adi/i.test(comments),
            quote: `Evaluation year: ${year}. ADI: ${adi}`,
            source: {
              publisher: "WHO and FAO",
              title: "JECFA evaluations",
              url,
              section: year,
            },
          }
        : null,
  };
}

/** Looks for a page with exactly this name. WHO also finds other names of it. */
export async function findEvaluation(name: string, read: ReadPage, stop: AbortSignal) {
  // The website blocks a visitor who sends signs such as "*".
  const asked = name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}-]+/gu, " ").trim();
  const answer = await read(
    `${site}/api/SearchChemical/ByPartialName/${encodeURIComponent(asked)}`,
    stop,
  );
  const results = resultsSchema.parse(JSON.parse(answer));
  const found = results.find((row) => row.Id > 0 && nameKey(row.Name) === nameKey(name));
  if (!found) return null;
  const url = `${site}/Home/Chemical/${found.Id}`;
  const evaluation = readEvaluation(await read(url, stop), url);
  const shown = evaluation.limit;
  return {
    ...evaluation,
    name: found.Name,
    limit: shown && {
      ...shown,
      source: { ...shown.source, section: `${found.Name}, ${shown.source.section}` },
    },
  };
}
