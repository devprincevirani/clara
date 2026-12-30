import type { UnknownWord } from "@/features/ingredients/records/unknown";

export type { UnknownWord };

/** What the screen says after an answer. "Undo" needs the word and the record. */
export type Said =
  | { kind: "written"; name: string; slug: string }
  | { kind: "named"; word: UnknownWord; name: string; slug: string }
  | { kind: "ignored" | "back" | "gone"; word: UnknownWord }
  | { kind: "failed" };
