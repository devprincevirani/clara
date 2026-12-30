"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { site } from "@/config/site";
import { useReady } from "@/lib/use-ready";

type Problem = "wrong" | "wait" | "failed";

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
    const form = new FormData(event.currentTarget);
    setPending(true);
    const result = await signIn(String(form.get("email")), String(form.get("password")));
    if (result) {
      setProblem(result);
      setPending(false);
      return;
    }
    // A full load, so that nothing from before the login stays on screen.
    window.location.assign(site.links.staff);
  }

  return (
    <form method="post" onSubmit={submit} className="max-w-md space-y-5">
      <Field name="email" label={t("email")}>
        {(props) => (
          <input {...props} type="email" autoComplete="username" required />
        )}
      </Field>
      <Field
        name="password"
        label={t("password")}
        error={problem ? t(problem) : null}
      >
        {(props) => (
          <input
            {...props}
            type="password"
            autoComplete="current-password"
            required
          />
        )}
      </Field>
      <Button
        type="submit"
        size="large"
        disabled={!ready || pending}
        className="w-full sm:w-auto"
      >
        {pending ? t("pending") : t("submit")}
      </Button>
    </form>
  );
}
