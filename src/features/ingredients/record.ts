import { z } from "zod";
import { additiveClasses } from "@/config/additive-classes";
import { verdictWords } from "@/config/wording";
import { AllergenGroup, IngredientKind } from "@/generated/prisma/enums";
import { routing } from "@/i18n/routing";
import { normalizeName } from "./normalize";

const line = z.string().trim().min(1);

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const shopperText = line.refine((text) => !verdictWords.test(text), {
  error: "Clara explains, it does not judge. Remove the verdict word.",
});

const textSchema = z.strictObject({
  displayName: line,
  explanation: shopperText,
  purpose: shopperText.nullable(),
  caution: shopperText.nullable(),
});

const sourceSchema = z.strictObject({
  publisher: line,
  title: line,
  url: z.url({ protocol: /^https$/ }),
  section: line,
  accessedAt: z.iso.date(),
});

/** The rules every ingredient must pass before it enters the database. */
export const ingredientRecordSchema = z
  .strictObject({
    slug,
    name: line,
    kind: z.enum(IngredientKind),
    insNumber: z
      .string()
      .regex(/^\d{3,4}[a-z]?(\([ivx]+\))?$/)
      .optional(),
    functionalClasses: z.array(z.enum(additiveClasses)).default([]),
    /** Slug of the general record, for example "lecithin" for soy lecithin. */
    variantOf: slug.optional(),
    isAddedSugar: z.boolean().default(false),
    allergens: z.array(z.enum(AllergenGroup)).default([]),
    aliases: z.array(line).default([]),
    texts: z.partialRecord(z.enum(routing.locales), textSchema),
    sources: z.array(sourceSchema).min(1),
  })
  .superRefine((record, context) => {
    const isAdditive = record.kind === IngredientKind.ADDITIVE;

    if (!record.texts[routing.defaultLocale]) {
      context.addIssue({
        code: "custom",
        path: ["texts"],
        message: `Text in "${routing.defaultLocale}" is required.`,
      });
    }
    if (isAdditive && record.functionalClasses.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["functionalClasses"],
        message: "An additive needs at least one functional class.",
      });
    }
    if (!isAdditive && (record.insNumber || record.functionalClasses.length)) {
      context.addIssue({
        code: "custom",
        path: ["kind"],
        message: "Only an additive can have an INS number or a class.",
      });
    }
  });

export type IngredientRecord = z.output<typeof ingredientRecordSchema>;

/** All names of a record, without repeats after normalizing. */
export function recordAliases(record: Pick<IngredientRecord, "name" | "aliases">) {
  const aliases = new Map<string, string>();
  for (const alias of [record.name, ...record.aliases]) {
    const normalized = normalizeName(alias);
    if (!aliases.has(normalized)) aliases.set(normalized, alias);
  }
  return [...aliases].map(([normalized, alias]) => ({ alias, normalized }));
}
