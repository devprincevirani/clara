import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { useResult } from "../result-context";
import { Thumb } from "../thumb";
import styles from "./details.module.css";

type FilmProps = { place: number; count: string; onGo: (place: number) => void };

/** Small photos of all ingredients: each one is one tap away. */
export function Film({ place, count, onGo }: FilmProps) {
  const t = useTranslations("details");
  const tags = useTranslations("result.tags");
  const { result, itemAt, nameOf, recordOf } = useResult();
  const strip = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  useEffect(() => {
    const current = strip.current?.children[place];
    if (!strip.current || !(current instanceof HTMLElement)) return;
    strip.current.scrollTo({
      left: current.offsetLeft - (strip.current.clientWidth - current.offsetWidth) / 2,
      behavior: placed.current ? "smooth" : "instant",
    });
    placed.current = true;
    // The arrow keys go on from the small photo that has the focus.
    if (strip.current.contains(document.activeElement)) {
      current.focus({ preventScroll: true });
    }
  }, [place]);

  if (result.ingredients.length < 2) return null;
  const last = result.ingredients.length - 1;
  const asks = itemAt(result.ingredients[place]!).status === "suggestion";

  return (
    <nav data-late aria-label={t("film")} className={styles.film}>
      {/* Not "disabled": the keyboard would lose its place at the last one. */}
      <button
        type="button"
        aria-label={t("previous")}
        aria-disabled={place === 0}
        className={styles.step}
        onClick={() => onGo(place - 1)}
      >
        <ArrowLeft aria-hidden />
      </button>
      <div ref={strip} className={styles.strip}>
        {result.ingredients.map((key, index) => {
          const item = itemAt(key);
          const number = recordOf(item)?.insNumber;
          // The small picture can be this number, so the label has it too.
          const label = [nameOf(item), number && tags("ins", { number })];
          return (
            <button
              key={key}
              type="button"
              aria-label={label.filter(Boolean).join(", ")}
              aria-current={index === place || undefined}
              // One stop for the Tab key, not 40. The arrow keys do the rest.
              tabIndex={index === place ? 0 : -1}
              className={styles.small}
              onClick={() => onGo(index)}
            >
              <Thumb item={item} />
            </button>
          );
        })}
      </div>
      <span className={cn(styles.count, styles.countInFilm)}>{count}</span>
      <button
        type="button"
        aria-label={t("next")}
        aria-disabled={place === last}
        // A question above has the filled button then.
        data-quiet={asks || undefined}
        className={cn(styles.step, styles.next)}
        onClick={() => onGo(place + 1)}
      >
        {t("nextShort")}
        <ArrowRight aria-hidden />
      </button>
    </nav>
  );
}
