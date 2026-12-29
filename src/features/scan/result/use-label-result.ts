import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import type { LabelResult } from "@/features/ingredients/result";

type State =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; result: LabelResult };

/** Asks the server to explain a list. "retry" asks again after a failure. */
export function useLabelResult(text: string) {
  const locale = useLocale();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/scan/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, locale }),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const result = (await response.json()) as LabelResult;
        setState({ status: "ready", result });
      } catch {
        if (!controller.signal.aborted) setState({ status: "failed" });
      }
    }
    void load();
    return () => controller.abort();
  }, [text, locale, attempt]);

  return {
    state,
    retry() {
      setState({ status: "loading" });
      setAttempt((count) => count + 1);
    },
  };
}
