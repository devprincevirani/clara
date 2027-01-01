import type { ReactNode } from "react";

/** The words of a text that somebody looks for. In the messages: <b>...</b>. */
export const strong = {
  b: (words: ReactNode) => <strong className="font-semibold text-ink">{words}</strong>,
};
