"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { site } from "@/config/site";
import { splitName } from "@/features/ingredients/short-name";
import { cn } from "@/lib/cn";
import styles from "./unknown.module.css";
import type { Said } from "./words";

/** The line stands in a small bar on a phone, and some words are very long. */
const shorten = (word: string) => (word.length > 30 ? `${word.slice(0, 28).trim()}…` : word);

type AnswerLineProps = {
  said: Said | null;
  onUndo: () => void;
  /** Also said to people who do not see the next word come in. */
  next?: string;
  className?: string;
};

/** What happened with the last word, and the way back. */
export function AnswerLine({ said, onUndo, next, className }: AnswerLineProps) {
  const t = useTranslations("staff.unknown");
  const canUndo = said?.kind === "named" || said?.kind === "ignored";

  return (
    <div data-bottom-bar={said ? "" : undefined} className={cn(styles.said, className)}>
      {/* Always there, so that a screen reader hears every change. */}
      <p role="status">
        {said
          ? t(`said.${said.kind}`, {
              word: "word" in said ? shorten(said.word.sample) : "",
              name: "name" in said ? splitName(said.name).name : "",
            })
          : null}
        {canUndo && next ? <span className="sr-only"> {t("next", { word: next })}</span> : null}
      </p>
      {canUndo ? (
        <button type="button" onClick={onUndo} className={styles.undo}>
          {t("undo")}
        </button>
      ) : null}
      {said?.kind === "written" ? (
        <Link href={site.links.record(said.slug)} className={styles.undo}>
          {t("check")}
        </Link>
      ) : null}
    </div>
  );
}
