import { ArrowUpRight, ChevronUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { RecordSource } from "@/features/ingredients/records/repository";
import { StaffPopover } from "../staff-popover";
import styles from "./review.module.css";
import { byDocument } from "./source-places";

/**
 * The way to the source beside the button that says "It matches". With more
 * than one document the person chooses. On a wide screen the sources stand
 * beside the card, so nobody needs this button there.
 */
export function OpenSource({ sources }: { sources: RecordSource[] }) {
  const t = useTranslations("staff.record");
  const documents = byDocument(sources);
  const newTab = <span className="sr-only"> ({t("newTab")})</span>;

  if (documents.length < 2) {
    return documents.map(([url]) => (
      <Button key={url} asChild variant="secondary" size="large" className={styles.openSource}>
        <a href={url} target="_blank" rel="noreferrer">
          <span>
            {t("openSource")}
            {newTab}
          </span>
          <ArrowUpRight aria-hidden strokeWidth={2.6} />
        </a>
      </Button>
    ));
  }
  return (
    <StaffPopover
      side="top"
      label={t("openSource")}
      button={
        <Button variant="secondary" size="large" className={styles.openSource}>
          {t("openSource")}
          <ChevronUp aria-hidden strokeWidth={2.6} />
        </Button>
      }
    >
      <ul className={styles.choices}>
        {documents.map(([url, places]) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noreferrer">
              <span>
                <b>{places[0]!.publisher}</b>
                {places.map(({ section }) => (
                  <span key={section}>{section}</span>
                ))}
              </span>
              {newTab}
              <ArrowUpRight aria-hidden strokeWidth={2.6} />
            </a>
          </li>
        ))}
      </ul>
    </StaffPopover>
  );
}
