import { ChevronDown, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";
import type { IngredientFact } from "@/features/ingredients/result";
import { Quote } from "../quote";
import styles from "./said.module.css";

type FactProps = { title: string; className?: string; children: ReactNode };

export function Fact({ title, className, children }: FactProps) {
  return (
    <div className={className}>
      <dt>{title}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/**
 * Where a sentence comes from: the page itself, and its exact words. Several facts
 * from one page share the link, and each piece of the text is there once.
 */
export function Proof({ facts }: { facts: IngredientFact[] }) {
  const t = useTranslations("details");
  const [open, setOpen] = useState(false);
  const words = useId();
  const { source, text } = facts[0]!;
  if (!source) return null;
  const all = [...new Set(facts.flatMap(({ quote }) => quote ?? []))];
  const quotes = all.filter((quote) => !all.some((other) => other !== quote && other.includes(quote)));

  return (
    <div className={styles.proof}>
      <a href={source.url} target="_blank" rel="noreferrer">
        {t("sourceOf", { publisher: source.publisher, section: source.section })}
        <ExternalLink aria-hidden />
        <span className="sr-only"> ({t("newTab")})</span>
      </a>
      {quotes.length > 0 ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={words}
            onClick={() => setOpen(!open)}
          >
            {t("sourceSays")}
            <ChevronDown aria-hidden />
          </button>
          <div id={words} hidden={!open} className={styles.words}>
            {quotes.map((quote) => (
              <Quote key={quote} quote={quote} text={text} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

/** One thing that we say, with its proof. */
export function Said({ fact }: { fact: IngredientFact }) {
  return (
    <>
      <p>{fact.text}</p>
      <Proof facts={[fact]} />
    </>
  );
}
