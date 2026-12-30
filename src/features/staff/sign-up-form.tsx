"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { RadioCards } from "@/components/ui/radio-cards";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import type { StaffRole } from "@/generated/prisma/enums";
import { useFollow } from "@/features/pictures/use-follow";
import { useReady } from "@/lib/use-ready";
import styles from "./entrance.module.css";
import { FlourHands } from "./flour-hands";
import { looksLikeEmail } from "./looks-like-email";
import { PasswordInput } from "./password-input";
import { signUpAction } from "./sign-up-action";

const fields = ["name", "email", "role", "password", "code"] as const;
type FieldName = (typeof fields)[number];
type Answers = Record<FieldName, string>;

const nothing: Answers = { name: "", email: "", role: "", password: "", code: "" };
const { min, max } = limits.password;

/**
 * What the browser can check, to help while somebody types. Whether the email
 * is free and the code is right is only known by the server, which decides.
 */
const looksDone: Record<FieldName, (text: string) => boolean> = {
  name: (text) => text.trim() !== "",
  email: looksLikeEmail,
  role: (text) => text !== "",
  password: (text) => text.length >= min && text.length <= max,
  code: (text) => text.trim() !== "",
};

function Tick({ shown }: { shown: boolean }) {
  return (
    <svg viewBox="0 0 26 26" aria-hidden className={styles.tick} data-shown={shown}>
      <path d="M5 14l5.5 5.5L21.5 7" />
    </svg>
  );
}

/** The whole sign-up screen: the form, and the flour that grows with it. */
export function SignUpForm({ children }: { children: ReactNode }) {
  const t = useTranslations("staff.signUp");
  const [state, action] = useActionState(signUpAction, null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [answers, setAnswers] = useState(nothing);
  /** Changed since the last answer of the server, so its error is old. */
  const [changed, setChanged] = useState<ReadonlySet<string>>(new Set());
  const [asked, setAsked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const screen = useFollow<HTMLDivElement>();
  const ready = useReady();

  function look() {
    if (!form.current) return;
    const data = new FormData(form.current);
    setAnswers({ ...nothing, ...(Object.fromEntries(data) as Partial<Answers>) });
  }

  // Also sees what was typed before our code ran, and that React empties the
  // password and the code after the server has answered.
  useEffect(() => {
    const frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const saved = state && "saved" in state ? state.saved : null;
  const answer = state && "errors" in state ? state : null;

  function problem(field: FieldName) {
    const done = looksDone[field](answers[field]);
    if (asked && !done) {
      return field === "code" ? t("errors.noCode") : t(`errors.${field}`, { min, max });
    }
    if (field === "role" || (done && changed.has(field))) return null;
    return answer?.errors[field] ?? null;
  }
  const isDone = (field: FieldName) =>
    looksDone[field](answers[field]) && !problem(field);
  const done = saved ? fields.length : fields.filter(isDone).length;

  function submit(event: FormEvent<HTMLFormElement>) {
    const missing = fields.find((field) => !looksDone[field](answers[field]));
    setAsked(Boolean(missing));
    if (!missing) {
      setChanged(new Set());
      return;
    }
    // The server would refuse it too, but then the password is typed again.
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem(missing);
    const input = field instanceof RadioNodeList ? field[0] : field;
    if (input instanceof HTMLElement) input.focus();
  }

  function change(event: FormEvent<HTMLFormElement>) {
    look();
    const { name } = event.target as HTMLInputElement;
    setChanged((before) => new Set(before).add(name));
  }

  return (
    <div
      ref={screen}
      className={styles.signUp}
      style={{ "--done": done / fields.length } as CSSProperties}
    >
      <FlourHands />
      <div className={styles.side}>
        {saved ? (
          <div role="status" className="max-w-2xl">
            <h1 className={styles.title}>{t("saved", { name: saved })}</h1>
            <Button asChild size="large" className="mt-8 max-sm:w-full">
              <Link href={site.links.staff}>{t("signIn")}</Link>
            </Button>
          </div>
        ) : (
          <>
            {children}
            <div className={styles.progress}>
              <span role="status">{t("done", { done, all: fields.length })}</span>
              <i aria-hidden />
            </div>
            <form
              ref={form}
              action={action}
              onSubmit={submit}
              onInput={change}
              noValidate={ready}
              className="grid gap-x-5.5 gap-y-6 sm:grid-cols-2"
            >
              <Field
                name="name"
                label={t("name")}
                error={problem("name")}
                beside={<Tick shown={isDone("name")} />}
              >
                {(props) => (
                  <input
                    {...props}
                    autoComplete="name"
                    required
                    defaultValue={answer?.values.name}
                  />
                )}
              </Field>
              <Field
                name="email"
                label={t("email")}
                error={problem("email")}
                beside={<Tick shown={isDone("email")} />}
              >
                {(props) => (
                  <input
                    {...props}
                    type="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    defaultValue={answer?.values.email}
                  />
                )}
              </Field>
              <RadioCards
                name="role"
                legend={t("role")}
                value={role}
                onChange={setRole}
                error={problem("role")}
                beside={<Tick shown={isDone("role")} />}
                className="sm:col-span-2"
                options={(["ADMIN", "REVIEWER"] as const).map((value) => ({
                  value,
                  label: t(`roles.${value}`),
                  hint: t(`roleHints.${value}`),
                }))}
              />
              <Field
                name="password"
                label={t("password")}
                error={problem("password")}
                beside={<Tick shown={isDone("password")} />}
                hint={
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    {t("passwordHint", { min })}
                    <span aria-hidden className={styles.marks}>
                      {Array.from({ length: min }, (_, place) => (
                        <i key={place} data-on={place < answers.password.length} />
                      ))}
                    </span>
                  </span>
                }
              >
                {(props) => (
                  <PasswordInput {...props} autoComplete="new-password" required />
                )}
              </Field>
              <Field
                name="code"
                label={t("code")}
                hint={t("codeHint")}
                error={problem("code")}
                beside={<Tick shown={isDone("code")} />}
              >
                {(props) => (
                  <input
                    {...props}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                  />
                )}
              </Field>
              <SubmitButton
                size="large"
                pending={t("pending")}
                className="w-full sm:col-span-2 sm:justify-self-start sm:w-auto"
              >
                {t("submit")}
              </SubmitButton>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
