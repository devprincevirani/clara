import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import type { IngredientDetails } from "@/features/ingredients/result";
import styles from "./details.module.css";

/** Every official document once, with all its places that we used. */
export function Sources({ sources }: Pick<IngredientDetails, "sources">) {
  const t = useTranslations("details");
  const documents = new Map<string, IngredientDetails["sources"]>();
  for (const source of sources) {
    documents.set(source.url, [...(documents.get(source.url) ?? []), source]);
  }

  return (
    <ul className={styles.sources}>
      {[...documents].map(([url, places]) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noreferrer">
            {places[0]!.publisher}: {places[0]!.title}
            <ExternalLink aria-hidden />
            <span className="sr-only"> ({t("newTab")})</span>
          </a>
          <small>{places.map(({ section }) => section).join("; ")}</small>
        </li>
      ))}
    </ul>
  );
}
