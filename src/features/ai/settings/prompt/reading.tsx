import { useTranslations } from "next-intl";
import { compareWords } from "@/lib/compare";
import styles from "./prompt.module.css";

const count = (text: string, sign: string) => text.split(sign).length - 1;

/** Without the comma and the brackets that belong to the words around it. */
function bare(text: string) {
  let word = text.replace(/[,.;]+$/, "");
  for (const [open, close] of ["()", "[]"] as const) {
    while (word.endsWith(close!) && count(word, close!) > count(word, open!)) word = word.slice(0, -1);
    while (word.startsWith(open!) && count(word, open!) > count(word, close!)) word = word.slice(1);
  }
  return word || text;
}

type ReadingProps = {
  /** What should be there. Without it, nothing is marked. */
  printed?: string;
  read: string;
  title: string;
  /** "added" marks only what is new here, for two answers beside each other. */
  mark?: "all" | "added";
};

/** What the AI copied, on paper. Each mark also says in words what is wrong. */
export function ReadingPaper({ printed, read, title, mark = "all" }: ReadingProps) {
  const t = useTranslations("staff.prompt.result");
  const parts = compareWords(printed ?? read, read);

  return (
    <div data-answer className={styles.paper}>
      <h3>{title}</h3>
      <p>
        {parts.map(({ text, kind }, place) => {
          if (kind === "same") return <span key={place}>{text} </span>;
          if (kind === "missing" && mark === "added") return null;
          const Mark = kind === "missing" ? "del" : "ins";
          return (
            <span key={place}>
              <Mark>
                {mark === "all" ? <b>{t(kind)} </b> : null}
                {bare(text)}
              </Mark>{" "}
            </span>
          );
        })}
      </p>
    </div>
  );
}
