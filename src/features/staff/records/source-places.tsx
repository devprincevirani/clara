import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Fragment, type CSSProperties } from "react";
import type { RecordSource } from "@/features/ingredients/records/repository";
import styles from "./review.module.css";

/** With many places the letters are smaller, so that all of them are seen. */
const most = ["5.75rem", "3.5rem", "2.75rem"];

/** The places to look, together for each document. */
export function byDocument(sources: RecordSource[]) {
  const documents = new Map<string, RecordSource[]>();
  for (const source of sources) {
    documents.set(source.url, [...(documents.get(source.url) ?? []), source]);
  }
  return [...documents];
}

/**
 * The official documents. The place to look stands in large letters, because
 * that is what a person needs in a long PDF.
 */
export function SourcePlaces({ sources }: { sources: RecordSource[] }) {
  const t = useTranslations("staff.record");

  return (
    <section
      className={styles.sources}
      style={{ "--most": most[sources.length - 1] ?? "2.25rem" } as CSSProperties}
    >
      <h2 className="text-heading">{t("sourcesTitle")}</h2>
      {sources.length === 0 ? <p className="mt-4 text-lg">{t("noSource")}</p> : null}
      <ul>
        {byDocument(sources).map(([url, places]) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer" className={styles.document}>
              {places.map(({ section }) => (
                <Place key={section} text={section} />
              ))}
              <span className={styles.about}>
                <b>{places[0]!.publisher}</b> {places[0]!.title}
              </span>
              <span className={styles.open}>
                {t("open")}
                <ArrowUpRight aria-hidden strokeWidth={2.6} />
              </span>
              <span className="sr-only"> ({t("newTab")})</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Place({ text }: { text: string }) {
  const longest = Math.max(8, ...text.split(/[\s-]+/).map((word) => word.length));
  return (
    <span className={styles.place} style={{ "--longest": longest } as CSSProperties}>
      {/* A word such as "5(2)(d)" never breaks in the middle. */}
      {text.split(" ").map((word, place) => (
        <Fragment key={place}>
          <span>{word}</span>{" "}
        </Fragment>
      ))}
    </span>
  );
}
