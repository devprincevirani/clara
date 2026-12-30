"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText, Field } from "@/components/ui/field";
import { site } from "@/config/site";
import { useReady } from "@/lib/use-ready";
import { looksLikeEmail } from "./looks-like-email";
import { PasswordInput } from "./password-input";

type Problem = "email" | "password" | "wrong" | "wait" | "failed";

async function signIn(email: string, password: string): Promise<Problem | null> {
  try {
    const response = await fetch("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (response.ok) return null;
    if (response.status === 429) return "wait";
    return response.status < 500 ? "wrong" : "failed";
  } catch {
    return "failed";
  }
}

export function LoginForm() {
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
