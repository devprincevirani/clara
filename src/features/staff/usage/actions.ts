"use server";

import { getTranslations } from "next-intl/server";
import { refresh } from "next/cache";
import { z } from "zod";
import { savePrice } from "@/features/ai/usage";
import { savePhotoLimits } from "@/features/scan/photo-limit";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";
import { limitsInput, most, priceInput } from "./form-input";

/** What a form shows after the server has answered. */
export type FormState<Field extends string> = {
  /** What was typed, so nothing is lost when something is wrong. */
  values: Record<Field, string>;
  errors: Partial<Record<Field, string>>;
  saved: boolean;
} | null;

const typed = (form: FormData, field: string) => String(form.get(field) ?? "").slice(0, 40);
const wrongFields = (error: z.ZodError) => new Set(error.issues.map(({ path }) => path[0]));

export type LimitsState = FormState<"photosPerVisitor" | "photosPerDay">;

export async function saveLimits(
  _previous: LimitsState,
  form: FormData,
): Promise<LimitsState> {
  await requireStaff("usage.manage");
  const values = {
    photosPerVisitor: typed(form, "photosPerVisitor"),
    photosPerDay: typed(form, "photosPerDay"),
  };
  const input = limitsInput.safeParse(values);
  if (!input.success) {
    const t = await getTranslations("staff.usage.limits");
    const wrong = wrongFields(input.error);
    return {
      values,
      errors: {
        photosPerVisitor: wrong.has("photosPerVisitor")
          ? t("visitorError", { most: most.photosPerVisitor })
          : undefined,
        photosPerDay: wrong.has("photosPerDay")
          ? t("siteError", { most: most.photosPerDay })
          : undefined,
      },
      saved: false,
    };
  }
  await savePhotoLimits(db, input.data);
  refresh();
  return { values, errors: {}, saved: true };
}

export type PriceState = FormState<"input" | "output">;

export async function saveModelPrice(
  modelRowId: string,
  _previous: PriceState,
  form: FormData,
): Promise<PriceState> {
  await requireStaff("usage.manage");
  const id = z.uuid().parse(modelRowId);
  const t = await getTranslations("staff.usage.price");
  const values = { input: typed(form, "input"), output: typed(form, "output") };
  const price = priceInput.safeParse(values);
  if (!price.success) {
    const wrong = wrongFields(price.error);
    return {
      values,
      errors: {
        input: wrong.has("input") ? t("error") : undefined,
        output: wrong.has("output") ? t("error") : undefined,
      },
      saved: false,
    };
  }
  // Somebody may have removed the model while this page was open.
  if (!(await db.aiModel.findUnique({ where: { id }, select: { id: true } }))) {
    return { values, errors: { input: t("gone") }, saved: false };
  }
  await savePrice(db, id, price.data);
  refresh();
  return { values, errors: {}, saved: true };
}
