import { readFileSync } from "node:fs";
import { z } from "zod";
import { ingredientRecordSchema } from "@/features/ingredients/record";

/**
 * In ingredients.json a source points to a document by its short name, so the
 * title and address of a document are written only once.
 */
const fileSchema = z.object({
  documents: z.record(
    z.string(),
    z.strictObject({
      publisher: z.string(),
      title: z.string(),
      url: z.string(),
      accessedAt: z.string(),
    }),
  ),
  ingredients: z.array(
    z.looseObject({
      slug: z.string(),
      sources: z.array(
        z.strictObject({
          document: z.string(),
          section: z.string(),
          url: z.string().optional(),
        }),
      ),
    }),
  ),
});

export function loadSeedRecords() {
  const file = new URL("./ingredients.json", import.meta.url);
  const { documents, ingredients } = fileSchema.parse(
    JSON.parse(readFileSync(file, "utf8")),
  );

  return ingredients.map((ingredient) => {
    const sources = ingredient.sources.map(({ document, ...source }) => {
      const details = documents[document];
      if (!details) {
        throw new Error(`${ingredient.slug}: unknown document "${document}"`);
      }
      return { ...details, ...source };
    });

    const result = ingredientRecordSchema.safeParse({ ...ingredient, sources });
    if (!result.success) {
      throw new Error(`${ingredient.slug}:\n${z.prettifyError(result.error)}`);
    }
    return result.data;
  });
}
