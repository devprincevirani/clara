import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import styles from "./form.module.css";

type NameChipsProps = {
  /** The name of the record. It is always one of the names. */
  main: string;
  names: string[];
  typed: string;
  onType: (typed: string) => void;
  onAdd: () => void;
  onRemove: (name: string) => void;
  error: string | null;
  /** More about the error, for example a link to the other record. */
  more?: ReactNode;
};

/** Other names on labels: type one, press Enter, and it becomes a chip. */
export function NameChips(props: NameChipsProps) {
  const { main, names, typed, onType, onAdd, onRemove, error, more } = props;
  const t = useTranslations("staff.recordForm");
  const field = useRef<HTMLInputElement>(null);

  return (
    <div>
      <Field name="names" label={t("names")} hint={t("namesHint")} error={error}>
        {(control) => (
          <div className={styles.withButton}>
            <input
              {...control}
              ref={field}
              autoComplete="off"
              enterKeyHint="enter"
              value={typed}
              onChange={(event) => onType(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                // Enter adds the name. It never sends the form.
                event.preventDefault();
                onAdd();
              }}
            />
            <Button
              variant="secondary"
              onClick={() => {
                onAdd();
                field.current?.focus();
              }}
            >
              {t("addName")}
            </Button>
          </div>
        )}
      </Field>
      {more}
      <ul className={styles.chips}>
        {main ? (
          <li>
            <span>{main}</span>
          </li>
        ) : null}
        {names.map((name) => (
          <li key={name}>
            <span>{name}</span>
            <button
              type="button"
              aria-label={t("removeName", { name })}
              onClick={() => {
                onRemove(name);
                field.current?.focus();
              }}
            >
              <X aria-hidden strokeWidth={2.6} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
