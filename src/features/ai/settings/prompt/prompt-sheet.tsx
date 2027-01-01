"use client";

import { Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { limits } from "@/config/limits";
import { buildInstructions, fixedRules } from "../../prompts/read-label";
import styles from "./prompt.module.css";

/** Most AI models count about four letters as one token. */
const lettersPerToken = 4;

const wide = "(min-width: 64rem)";

function useWide() {
  return useSyncExternalStore(
    (listener) => {
      const media = window.matchMedia(wide);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    () => window.matchMedia(wide).matches,
    () => false,
  );
}

type PromptSheetProps = {
  text: string;
  /** The text that Clara had from the start. */
  own: string;
  onChange: (text: string) => void;
  onOwn: () => void;
  /** False until the browser can keep what is typed. */
  ready: boolean;
};

/** The whole text that the AI gets, as one sheet: what you may change, and what not. */
export function PromptSheet({ text, own, onChange, onOwn, ready }: PromptSheetProps) {
  const t = useTranslations("staff.prompt");
  // On a phone they would stand between the text and its test.
  const isWide = useWide();
  const left = limits.prompt - text.length;
  const tokens = Math.round(buildInstructions(text).length / lettersPerToken / 10) * 10;

  return (
    <div className={`day ${styles.sheet}`}>
      <div className={styles.mine}>
        <label htmlFor="prompt">{t("mine.title")}</label>
        <p id="prompt-tips">{t("mine.tips")}</p>
        <textarea
          id="prompt"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          readOnly={!ready}
          maxLength={limits.prompt}
          rows={16}
          spellCheck
          aria-describedby="prompt-tips prompt-size"
        />
        <p id="prompt-size" className={styles.size}>
          {left < 500 ? t("mine.left", { left }) : t("mine.tokens", { tokens })}
        </p>
        {text.trim() === own.trim() ? null : (
          <button type="button" className={styles.own} disabled={!ready} onClick={onOwn}>
            {t("mine.own")}
          </button>
        )}
      </div>
      <details className={styles.fixed} open={isWide}>
        <summary>
          <Lock aria-hidden strokeWidth={2.6} />
          <span>{t("fixed.title", { count: fixedRules.length })}</span>
        </summary>
        <p>{t("fixed.why")}</p>
        <ul>
          {fixedRules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
