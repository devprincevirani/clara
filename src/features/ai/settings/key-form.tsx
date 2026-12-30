"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { changeKey } from "../actions";
import { KeyField } from "./key-field";
import { TestingMark } from "./testing";

/** Closed until the admin wants to change the key. */
export function KeyForm({ platformId }: { platformId: string }) {
  const t = useTranslations("staff.platform.key");
  const [state, action] = useActionState(changeKey.bind(null, platformId), null);
  const saved = state && "saved" in state ? state.saved : null;
  const error = state && "error" in state ? state.error : null;
  const opener = useRef<HTMLElement>(null);

  // The button that was pressed is gone, so the keyboard goes to the opener.
  useEffect(() => {
    if (saved) opener.current?.focus();
  }, [saved, state]);

  return (
    <>
      <p role="status" className={saved ? "mt-3 text-lg font-bold" : undefined}>
        {saved}
      </p>
      {/* A new key closes the form again. */}
      <details key={saved ? "saved" : "open"} className="mt-4">
        <summary
          ref={opener}
          className="inline-flex min-h-touch cursor-pointer list-none items-center rounded-control px-5 py-2.5 font-bold leading-tight ring-2 ring-inset ring-current transition hover:bg-control/16 [&::-webkit-details-marker]:hidden"
        >
          {t("change")}
        </summary>
        <form action={action} noValidate className="mt-6 grid gap-5">
          <TestingMark />
          <KeyField label={t("label")} hint={t("hint")} answer={state} error={error} />
          <SubmitButton
            size="large"
            pending={t("pending", { seconds: limits.aiSeconds })}
            className="w-full sm:w-auto sm:justify-self-start"
          >
            {t("submit")}
          </SubmitButton>
        </form>
      </details>
    </>
  );
}
