"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { RadioCards } from "@/components/ui/radio-cards";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import type { StaffRole } from "@/generated/prisma/enums";
import { signUpAction } from "./sign-up-action";

export function SignUpForm() {
  const t = useTranslations("staff.signUp");
  const [state, action] = useActionState(signUpAction, null);
  const [role, setRole] = useState<StaffRole>("ADMIN");

  if (state && "saved" in state) {
    return (
      <div role="status">
        <p className="text-xl font-semibold">{t("saved", { name: state.saved })}</p>
        <Button asChild size="large" className="mt-6">
          <Link href={site.links.staff}>{t("signIn")}</Link>
        </Button>
      </div>
    );
  }

  const { errors, values } = state ?? { errors: {}, values: undefined };
  return (
    <form action={action} noValidate className="max-w-xl space-y-6">
      <Field name="name" label={t("name")} error={errors.name}>
        {(props) => (
          <input {...props} autoComplete="name" defaultValue={values?.name} />
        )}
      </Field>
      <Field name="email" label={t("email")} error={errors.email}>
        {(props) => (
          <input
            {...props}
            type="email"
            autoComplete="username"
            defaultValue={values?.email}
          />
        )}
      </Field>
      <RadioCards
        name="role"
        legend={t("role")}
        value={role}
        onChange={setRole}
        options={[
          { value: "ADMIN", label: t("roles.ADMIN"), hint: t("roleHints.ADMIN") },
          {
            value: "REVIEWER",
            label: t("roles.REVIEWER"),
            hint: t("roleHints.REVIEWER"),
          },
        ]}
      />
      <Field
        name="password"
        label={t("password")}
        hint={t("passwordHint", limits.password)}
        error={errors.password}
      >
        {(props) => (
          <input {...props} type="password" autoComplete="new-password" />
        )}
      </Field>
      <Field name="code" label={t("code")} hint={t("codeHint")} error={errors.code}>
        {(props) => (
          <input
            {...props}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
      </Field>
      <SubmitButton size="large" pending={t("pending")} className="w-full sm:w-auto">
        {t("submit")}
      </SubmitButton>
    </form>
  );
}
