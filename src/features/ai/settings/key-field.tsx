"use client";

import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Field } from "@/components/ui/field";
import styles from "./key-field.module.css";

type KeyFieldProps = {
  label: string;
  hint: ReactNode;
  /** Stands in the line of the label, for example a link. */
  beside?: ReactNode;
  /** The last answer of the server. The field is empty again after it. */
  answer: unknown;
  error?: string | null;
};

/**
 * Browsers ignore "off" on a password field. They then fill in the password of
 * the admin, and the email in the field before it. A code that is used once has
 * no saved value. "new-password" also stops it, but Safari then offers a
 * password of its own. The others are for programs that keep passwords.
 */
const notALogin = {
  autoComplete: "one-time-code",
  "data-1p-ignore": true,
  "data-bwignore": true,
  "data-lpignore": "true",
  "data-form-type": "other",
};

/** The same rule as on the server, which decides. */
const looksWhole = (key: string) => /^[\x21-\x7e]{8,500}$/.test(key);

/**
 * A field for a secret key. When you leave it, it locks: only the last 4
 * characters stay on screen. The key itself waits in the hidden input until
 * the form is sent.
 */
export function KeyField({ label, hint, beside, answer, error }: KeyFieldProps) {
  const t = useTranslations("staff.key");
  const input = useRef<HTMLInputElement>(null);
  const reopened = useRef(false);
  const [last4, setLast4] = useState<string | null>(null);
  const [problem, setProblem] = useState<"incomplete" | "again" | null>(null);

  // React empties the form after every answer, so the key is gone from it.
  const [seen, setSeen] = useState(answer);
  if (seen !== answer) {
    setSeen(answer);
    setProblem(last4 ? "again" : null);
    setLast4(null);
  }

  function lock() {
    const key = input.current?.value.trim() ?? "";
    if (key === "") return;
    setProblem(looksWhole(key) ? null : "incomplete");
    setLast4(looksWhole(key) ? key.slice(-4) : null);
  }

  /** A key that is locked can only be replaced, never shown again. */
  function openAgain() {
    if (input.current) input.current.value = "";
    reopened.current = true;
    setLast4(null);
  }

  // The input can only get the cursor after it is drawn again.
  useEffect(() => {
    if (!reopened.current) return;
    reopened.current = false;
    input.current?.focus();
  }, [last4]);

  return (
    <Field
      name="api-key"
      label={label}
      beside={beside}
      hint={hint}
      error={last4 ? null : problem === "incomplete" ? t(problem) : (error ?? (problem && t(problem)))}
    >
      {(props) => (
        <div className={styles.key} data-locked={last4 !== null}>
          <input
            {...props}
            ref={input}
            type="password"
            {...notALogin}
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t("paste")}
            onInput={() => setProblem(null)}
            onBlur={lock}
          />
          <p role="status" className="sr-only">
            {last4 ? t("locked", { last4 }) : null}
          </p>
          {last4 ? (
            <div className={styles.locked}>
              <span className={styles.cover}>
                <Lock aria-hidden strokeWidth={2.6} className="size-6 shrink-0" />
                <button type="button" onClick={openAgain}>
                  {t("another")}
                </button>
              </span>
              <span aria-hidden className={styles.last}>
                {last4}
              </span>
            </div>
          ) : null}
        </div>
      )}
    </Field>
  );
}
