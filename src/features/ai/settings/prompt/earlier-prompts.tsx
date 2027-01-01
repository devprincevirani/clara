"use client";

import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import type { PromptVersion } from "@/features/ai/prompt-repository";
import { compareLines } from "@/lib/compare";
import styles from "./prompt.module.css";

/** With fewer photos, the number says more about the photos than about the prompt. */
export const enoughPhotos = 20;

/** How many photos the AI could not read in that time. */
function Unread({ all, unread }: PromptVersion["photos"]) {
  const t = useTranslations("staff.prompt.earlier");
  if (all < enoughPhotos) return <p className={styles.few}>{t("few", { all })}</p>;
  return (
    <div className={styles.unread}>
      <p>{t.rich("unread", { all, unread, big: (number) => <b>{number}</b> })}</p>
      <i aria-hidden style={{ "--share": `${(unread / all) * 100}%` } as CSSProperties} />
    </div>
  );
}

type EarlierPromptsProps = {
  versions: PromptVersion[];
  ready: boolean;
  onPutBack: (version: PromptVersion) => void;
};

/** Every prompt that shoppers got, and how well the AI read with it. */
export function EarlierPrompts({ versions, ready, onPutBack }: EarlierPromptsProps) {
  const t = useTranslations("staff.prompt.earlier");
  const format = useFormatter();

  return (
    <section className={`day ${styles.earlier}`}>
      <h2 className="text-title max-sm:text-[2.875rem]">{t("title")}</h2>
      <ol>
        {versions.map((version, place) => {
          const before = versions[place + 1];
          const changes = before ? compareLines(before.text, version.text) : [];
          const date =
            version.since &&
            format.dateTime(version.since, { dateStyle: "medium", timeStyle: "short" });
          const name = (!version.isOwn && date) || t("own");
          return (
            <li key={version.id}>
              <div>
                <h3>{name}</h3>
                <p className={styles.who}>
                  {version.isOwn && date ? `${t("ownBack", { date })} ` : null}
                  {date ? (version.by ? t("by", { name: version.by }) : t("gone")) : t("ownHint")}
                </p>
              </div>
              <div className={styles.changes}>
                {changes.length > 0 ? (
                  <ul>
                    {changes.map(({ text, kind }, line) => (
                      <li key={line}>
                        <strong>{t(kind === "added" ? "added" : "takenOut")}</strong>{" "}
                        {text.replace(/^[-–•]\s*/, "")}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <details>
                  <summary>{t("whole")}</summary>
                  <p>{version.text}</p>
                </details>
              </div>
              <Unread {...version.photos} />
              {place === 0 ? (
                <p>
                  <Tag tone="strong">{t("inUse")}</Tag>
                </p>
              ) : (
                <Button
                  variant="secondary"
                  disabled={!ready}
                  aria-label={t("putBackName", { name })}
                  onClick={() => onPutBack(version)}
                >
                  {t("putBack")}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
