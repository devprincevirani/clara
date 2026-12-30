"use server";

import { getTranslations } from "next-intl/server";
import { limits } from "@/config/limits";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signUp } from "./sign-up";
import { staffInput } from "./staff-input";

type Field = "name" | "email" | "password" | "code";

export type SignUpState =
  | { saved: string }
  | {
      errors: Partial<Record<Field, string>>;
      /** What was typed, without the password and the code. */
      values: { name: string; email: string };
    }
  | null;

/** Open to everybody, because the sign-up code decides who gets an account. */
export async function signUpAction(
  _previous: SignUpState,
  form: FormData,
): Promise<SignUpState> {
  const t = await getTranslations("staff.signUp.errors");
  const text = (field: string) => String(form.get(field) ?? "");
  const values = { name: text("name"), email: text("email") };
  const code = text("code");
  if (!env.SIGN_UP_CODE) return { values, errors: { code: t("closed") } };

  const person = staffInput.safeParse({
    ...values,
    password: text("password"),
    role: text("role"),
  });
  if (!person.success || !code) {
    const wrong = new Set(person.error?.issues.map(({ path }) => path[0]));
    return {
      values,
      errors: {
        name: wrong.has("name") ? t("name") : undefined,
        email: wrong.has("email") ? t("email") : undefined,
        password: wrong.has("password") ? t("password", limits.password) : undefined,
        code: code ? undefined : t("noCode"),
      },
    };
  }

  const result = await signUp(db, env.SIGN_UP_CODE, code, person.data);
  switch (result) {
    case "saved":
      return { saved: person.data.name };
    case "emailTaken":
      return { values, errors: { email: t("emailTaken") } };
    case "code":
      return { values, errors: { code: t("code") } };
    case "wait":
      return {
        values,
        errors: { code: t("wait", { minutes: limits.signUp.minutes }) },
      };
  }
}
