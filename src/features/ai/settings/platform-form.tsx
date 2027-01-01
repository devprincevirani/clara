"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useActionState,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { ErrorText, Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { aiPlatforms } from "@/config/ai-platforms";
import type { AiPlatformKind } from "@/generated/prisma/enums";
import { useCalm } from "@/lib/use-calm";
import { addPlatform } from "../actions";
import { KeyField } from "./key-field";
import styles from "./platform-form.module.css";
import { Steps } from "./steps";

const kinds = Object.keys(aiPlatforms) as AiPlatformKind[];

type PlatformFormProps = {
  title: ReactNode;
  /** The sample label on its table. */
  table: ReactNode;
};

/**
 * First four very large names. The chosen one becomes a sheet with the fields,
 * and the others stay behind it, so you can still take another one.
 */
export function PlatformForm({ title, table }: PlatformFormProps) {
  const t = useTranslations("staff.newPlatform");
  const keyTexts = useTranslations("staff.key");
  const [state, action] = useActionState(addPlatform, null);
  const [kind, setKind] = useState<AiPlatformKind | null>(null);
  /** Follows the platform until the admin types a name. */
  const [ownName, setOwnName] = useState<string | null>(null);
  const withMouse = useRef(false);
  const fields = useRef<HTMLDivElement>(null);
  const calm = useCalm();

  function choose(next: AiPlatformKind) {
    const change = () => {
      flushSync(() => setKind(next));
      window.scrollTo({ top: 0, behavior: "instant" });
      // With the keyboard you may still be on your way to another name.
      if (withMouse.current) fields.current?.querySelector("input")?.focus();
      withMouse.current = false;
    };
    if (calm || !("startViewTransition" in document)) return change();
    // Not ready when another name is chosen meanwhile. Nothing is lost then.
    document.startViewTransition(change).ready.catch(() => {});
  }

  const isOther = kind === "OPENAI_COMPATIBLE";
  const { name: usualName = "", keyPage } = kind ? aiPlatforms[kind] : {};
  const nameField = (
    <Field
      // A plain "name" makes Safari offer the name of the admin.
      name="platform-name"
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
  );

  // How far a name lies behind the sheet. The last one lies right behind it.
  const behind = kinds.filter((value) => value !== kind).reverse();

  return (
    <form action={action} noValidate data-chosen={kind !== null} className={styles.form}>
      <div className={styles.top}>
        {title}
        <Steps now={kind ? "key" : "choose"} />
      </div>
      <fieldset className={styles.kinds}>
        <legend className="sr-only">{t("kind")}</legend>
        {state?.errors.kind ? <ErrorText>{state.errors.kind}</ErrorText> : null}
        {kinds.map((value) => {
          const isFront = value === kind;
          return (
            <label
              key={value}
              className={isFront ? `day ${styles.kind}` : styles.kind}
              data-front={isFront}
              onPointerDown={(event) => {
                withMouse.current = event.pointerType === "mouse";
              }}
              style={
                {
                  "--behind": behind.indexOf(value) + 1,
                  viewTransitionName: `platform-${value}`,
                  viewTransitionClass: "staff-sheet",
                } as CSSProperties
              }
            >
              <input
                type="radio"
                name="kind"
                value={value}
                // Follows the choice, so the reset of the form keeps it.
                defaultChecked={isFront}
                onChange={() => choose(value)}
              />
              <span
                className={styles.name}
                style={
                  {
                    viewTransitionName: `platform-name-${value}`,
                    viewTransitionClass: "staff-move",
                  } as CSSProperties
                }
              >
                {aiPlatforms[value].name || t("otherKind")}
              </span>
              <ArrowRight aria-hidden strokeWidth={2.6} />
            </label>
          );
        })}
      </fieldset>

      {kind ? (
        <div className={`day ${styles.sheet}`}>
          <div ref={fields} className={styles.fields}>
            {isOther ? (
              <>
                {nameField}
                <Field
                  name="base-url"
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
                      placeholder="https://"
                      defaultValue={state?.values.address}
                    />
                  )}
                </Field>
              </>
            ) : null}
            <KeyField
              label={t("key")}
              hint={t("keyHint")}
              beside={
                keyPage ? (
                  <a
                    href={keyPage}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-touch items-center text-lg font-bold text-action underline underline-offset-4 sm:ml-auto"
                  >
                    {t("getKey", { name: usualName })}
                    <span className="sr-only"> {keyTexts("newTab")}</span>
                  </a>
                ) : null
              }
              answer={state}
              error={state?.errors.key}
            />
            {isOther ? null : nameField}
            <SubmitButton
              size="large"
              pending={t("pending")}
              className="w-full sm:w-auto sm:justify-self-start"
            >
              {t("submit")}
            </SubmitButton>
          </div>
          {table}
        </div>
      ) : (
        table
      )}
    </form>
  );
}
