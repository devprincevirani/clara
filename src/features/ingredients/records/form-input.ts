import { randomUUID } from "node:crypto";
import { z } from "zod";
import { additiveClasses } from "@/config/additive-classes";
import { limits } from "@/config/limits";
import { verdictWords } from "@/config/wording";
import { AllergenGroup, IngredientKind } from "@/generated/prisma/enums";
import { routing } from "@/i18n/routing";
import { extractInsNumbers } from "../ins-number";
import { ingredientRecordSchema, type IngredientRecord } from "../record";
import { splitName } from "../short-name";
import type { RecordErrors, RecordForm } from "./form";
import type { StaffRecord } from "./repository";

const max = limits.record;
const text = z.string().trim();

/** The shape only. What is wrong with a field is told to the person below. */
const formSchema = z.strictObject({
  displayName: text,
  kind: z.enum(IngredientKind).nullable(),
  insNumber: text,
  functionalClasses: z.array(z.enum(additiveClasses)),
  isAddedSugar: z.boolean(),
  allergens: z.array(z.enum(AllergenGroup)),
  names: z.array(text).max(max.names * 2),
  variantOf: text.nullable(),
  explanation: text,
  purpose: text,
  caution: text,
  sources: z
    .array(z.strictObject({ publisher: text, title: text, url: text, section: text }))
    .max(max.sources),
}) satisfies z.ZodType<RecordForm>;

/** Takes "INS 500(ii)", "E500(ii)" and "500(ii)". Null when it is no number. */
function readInsNumber(value: string) {
  const { rest, numbers } = extractInsNumbers(value);
  return !rest && numbers.length === 1 ? numbers[0]!.number : null;
}

function toSlug(name: string) {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  // "new" is the address of the empty form, and Hindi names have no Latin letter.
  return !slug || slug === "new" ? `record-${randomUUID().slice(0, 8)}` : slug;
}

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Turns the form into a record that follows every rule, or says what is wrong
 * with which field. "current" is the stored record when it is a change.
 */
export function readRecordForm(
  input: unknown,
  current: StaffRecord | null,
): { record: IngredientRecord } | { errors: RecordErrors } {
  const form = formSchema.parse(input);
  const errors: RecordErrors = {};

  const isAdditive = form.kind === "ADDITIVE";
  const names = form.names.filter(Boolean);
  const insNumber = isAdditive && form.insNumber ? readInsNumber(form.insNumber) : undefined;

  if (!form.displayName) errors.displayName = "missing";
  if (form.displayName.length > max.name) errors.displayName = "long";
  if (names.length > max.names || names.some((name) => name.length > max.name)) {
    errors.names = "long";
  }
  if (!form.kind) errors.kind = "missing";
  if (insNumber === null) errors.insNumber = "number";
  if (isAdditive && form.functionalClasses.length === 0) {
    errors.functionalClasses = "missing";
  }
  if (!form.explanation) errors.explanation = "missing";
  for (const field of ["explanation", "purpose", "caution"] as const) {
    if (form[field].length > max.text) errors[field] = "long";
    if (verdictWords.test(form[field])) errors[field] = "verdict";
  }
  if (form.sources.length === 0) errors.sources = "missing";
  form.sources.forEach(({ publisher, title, url, section }, place) => {
    const isHttps = z.url({ protocol: /^https$/ }).max(max.url).safeParse(url).success;
    const long = [publisher, title, section].some((part) => part.length > max.sourceText);
    if (!publisher || !title || !section) errors[`sources.${place}`] = "missing";
    else if (long) errors[`sources.${place}`] = "long";
    else if (!isHttps) errors[`sources.${place}`] = "address";
  });
  if (Object.keys(errors).length > 0) return { errors };

  const { name } = splitName(form.displayName);
  const key = (source: { url: string; section: string }) => `${source.url} ${source.section}`;
  const readOn = new Map(
    current?.sources.map((source) => [key(source), source.accessedAt]),
  );
  // The same place twice is one source.
  const sources = [...new Map(form.sources.map((source) => [key(source), source])).values()];

  const result = ingredientRecordSchema.safeParse({
    slug: current?.slug ?? toSlug(name),
    name,
    kind: form.kind,
    insNumber: insNumber ?? undefined,
    functionalClasses: isAdditive ? form.functionalClasses : [],
    variantOf: form.variantOf && form.variantOf !== current?.slug ? form.variantOf : undefined,
    // Additives such as sweeteners are never "added sugar".
    isAddedSugar: !isAdditive && form.isAddedSugar,
    allergens: form.allergens,
    aliases: names,
    texts: {
      [routing.defaultLocale]: {
        displayName: form.displayName,
        explanation: form.explanation,
        purpose: form.purpose || null,
        caution: form.caution || null,
      },
    },
    sources: sources.map((source) => ({
      ...source,
      accessedAt: readOn.get(key(source)) ?? today(),
    })),
  });
  // Every rule has its own message above. This is the last check.
  return result.success ? { record: result.data } : { errors: { form: "wrong" } };
}
