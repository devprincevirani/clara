"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText, Field } from "@/components/ui/field";
import { site } from "@/config/site";
import { useReady } from "@/lib/use-ready";
import { looksLikeEmail } from "./looks-like-email";
import { PasswordInput } from "./password-input";

type Problem = "email" | "password" | "wrong" | "wait" | "wrongAddress" | "failed";

async function signIn(email: string, password: string): Promise<Problem | null> {
  try {
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (response.ok) return null;
    if (response.status === 401) return "wrong";
    if (response.status === 429) return "wait";
    // The server only takes a login from the address that it knows.
    return response.status === 403 ? "wrongAddress" : "failed";
  } catch {
    return "failed";
  }
}

/** "mainAddress" is where signing in always works. */
export function LoginForm({ mainAddress }: { mainAddress: string }) {
  const t = useTranslations("staff.login");
  const ready = useReady();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = event.currentTarget.elements;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));

    const missing = !looksLikeEmail(email) ? "email" : !password ? "password" : null;
    if (missing) {
      setProblem(missing);
      (fields.namedItem(missing) as HTMLInputElement).focus();
      return;
    }

    setPending(true);
    const result = await signIn(email, password);
    if (result) {
      setProblem(result);
      setPending(false);
      return;
    }
    // A full load, so that nothing from before the login stays on screen.
    window.location.assign(site.links.staff);
  }

  const atPassword = problem === "wrong" || problem === "password";
  return (
    // "post", so that a password can never get into the address.
    <form method="post" noValidate={ready} onSubmit={submit} className="grid gap-5">
      <Field
        name="email"
        label={t("email")}
        error={problem === "email" ? t("emailMissing") : null}
      >
        {(props) => (
          <input
            {...props}
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        )}
      </Field>
      <Field
        name="password"
        label={t("password")}
        error={atPassword ? t(problem === "wrong" ? "wrong" : "passwordMissing") : null}
      >
        {(props) => (
          <PasswordInput {...props} autoComplete="current-password" required />
        )}
      </Field>
      <div>
        {problem === "wait" || problem === "failed" ? (
          <div className="mb-4">
            <ErrorText>{t(problem)}</ErrorText>
          </div>
        ) : null}
        {problem === "wrongAddress" ? (
          <div className="mb-4">
            <ErrorText>
              {t.rich("wrongAddress", {
                address: new URL(mainAddress).host,
                link: (address) => (
                  <a
                    href={new URL(site.links.staffLogin, mainAddress).href}
                    className="flex min-h-touch w-fit items-center font-bold underline underline-offset-4 wrap-anywhere"
                  >
                    {address}
                  </a>
                ),
              })}
            </ErrorText>
          </div>
        ) : null}
        <Button
          type="submit"
          size="large"
          disabled={!ready}
          aria-disabled={pending || undefined}
          className="w-full aria-disabled:opacity-60"
        >
          <span aria-live="polite">{pending ? t("pending") : t("submit")}</span>
        </Button>
      </div>
    </form>
  );
}
