"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { RadioCards } from "@/components/ui/radio-cards";
import { SubmitButton } from "@/components/ui/submit-button";
import { aiPlatforms } from "@/config/ai-platforms";
import type { AiPlatformKind } from "@/generated/prisma/enums";
import { addPlatform } from "../actions";

const kinds = Object.keys(aiPlatforms) as AiPlatformKind[];

export function PlatformForm() {
  const t = useTranslations("staff.newPlatform");
  const [state, action] = useActionState(addPlatform, null);
  const [kind, setKind] = useState<AiPlatformKind>("GOOGLE");
  /** Follows the platform until the admin types a name. */
  const [ownName, setOwnName] = useState<string | null>(null);
  const { name: usualName, keyPage } = aiPlatforms[kind];

  return (
    <form action={action} noValidate className="max-w-xl space-y-7">
      <RadioCards
        name="kind"
        legend={t("kind")}
        value={kind}
        onChange={setKind}
        options={kinds.map((value) => ({
          value,
          label: aiPlatforms[value].name || t("otherKind"),
        }))}
      />

      {kind === "OPENAI_COMPATIBLE" ? (
        <Field
          name="address"
          label={t("address")}
          hint={t("addressHint")}
          error={state?.errors.address}
        >
          {(props) => (
            <input
              {...props}
              type="url"
              inputMode="url"
              autoComplete="off"
              defaultValue={state?.values.address}
            />
          )}
        </Field>
      ) : null}

      <Field
        name="name"
        label={t("name")}
        hint={t("nameHint")}
        error={state?.errors.name}
      >
        {(props) => (
          <input
            {...props}
            autoComplete="off"
            maxLength={60}
            value={ownName ?? usualName}
            onChange={(event) => setOwnName(event.target.value)}
          />
        )}
      </Field>

      <Field
        name="key"
        label={t("key")}
        hint={
          <>
            {t("keyHint")}
            {keyPage ? (
              <a
                href={keyPage}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-touch w-fit items-center font-semibold text-action underline underline-offset-4"
              >
                {t("getKey", { name: usualName })}
              </a>
            ) : null}
          </>
        }
        error={state?.errors.key}
      >
        {(props) => (
          <input {...props} type="password" autoComplete="off" spellCheck={false} />
        )}
      </Field>

      <SubmitButton size="large" pending={t("pending")} className="w-full sm:w-auto">
        {t("submit")}
      </SubmitButton>
    </form>
  );
}
