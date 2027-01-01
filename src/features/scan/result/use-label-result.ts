import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import type { LabelResult } from "@/features/ingredients/result";

type State =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; result: LabelResult };

/** Milliseconds between two questions while Clara looks something up. */
const pause = 2500;

const wait = (ms: number, stop: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    stop.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });

/**
 * Asks the server to explain a list. While Clara looks up an ingredient, it asks
 * again until the server says that nothing is open. "retry" asks again after a
 * failure.
 */
export function useLabelResult(text: string) {
  const locale = useLocale();
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function ask(again: boolean) {
      const response = await fetch("/api/scan/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, locale, again }),
        signal,
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      return response.text();
    }

    async function load() {
      let last: string;
      try {
        last = await ask(false);
        setState({ status: "ready", result: JSON.parse(last) as LabelResult });
      } catch {
        if (!signal.aborted) setState({ status: "failed" });
        return;
      }
      while ((JSON.parse(last) as LabelResult).looking.length > 0) {
        await wait(pause, signal);
        if (signal.aborted) return;
        // Without a connection the page keeps what it has, and asks later.
        const next = await ask(true).catch(() => last);
        if (signal.aborted) return;
        if (next !== last) setState({ status: "ready", result: JSON.parse(next) as LabelResult });
        last = next;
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
