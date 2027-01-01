import { useEffect, useRef } from "react";

/** After an answer with mistakes, the keyboard goes to the first of them. */
export function useFirstMistake(answer: unknown) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (answer) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [answer]);
  return form;
}
