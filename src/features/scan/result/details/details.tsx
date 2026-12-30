import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useRef, useState, type KeyboardEvent } from "react";
import type { ResultItem } from "@/features/ingredients/result";
import { useFollow } from "@/features/pictures/use-follow";
import { useSwipe } from "@/features/pictures/use-swipe";
import { cn } from "@/lib/cn";
import { useResult } from "../result-context";
import { Caption } from "./caption";
import styles from "./details.module.css";
import { Film } from "./film";
import { LargePicture } from "./large-picture";
import { Words } from "./words";

type DetailsProps = {
  item: ResultItem;
  onGo: (item: ResultItem) => void;
  onClose: () => void;
  /** After closing, with the key of the ingredient that was open. */
  onClosed: (key: string) => void;
  /** The user confirms that the label says another name. */
  onCorrect: (item: ResultItem, name: string) => void;
};

/** One step to another ingredient: 1 is forward, -1 is back. */
type Step = { from: ResultItem | null; direction: 1 | -1 };

/** Everything about one ingredient. It covers the result, which stays as it is. */
export function Details({ item, onGo, onClose, onClosed, onCorrect }: DetailsProps) {
  const t = useTranslations("details");
  const { result, itemAt, nameOf } = useResult();
  const [step, setStep] = useState<Step | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const photo = useFollow<HTMLElement>();

  const keys = result.ingredients;
  const place = keys.indexOf(item.key);
  const total = keys.length;

  function go(to: number) {
    const key = keys[to];
    if (key === undefined || to === place) return;
    setStep({ from: item, direction: to > place ? 1 : -1 });
    onGo(itemAt(key));
    scroller.current?.scrollTo(0, 0);
  }

  function onKeyDown(event: KeyboardEvent) {
    // A slider and the magnifying glass use the arrows themselves.
    if (event.defaultPrevented || event.target instanceof HTMLInputElement) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowRight") go(place + 1);
    if (event.key === "ArrowLeft") go(place - 1);
  }

  const count = t("place", { place: place + 1, total });
  const direction = step ? (step.direction > 0 ? "next" : "previous") : undefined;

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          data-details={item.key}
          data-direction={direction}
          onKeyDown={onKeyDown}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed(item.key);
          }}
          className={cn("night", styles.screen)}
        >
          <div ref={scroller} className={styles.scroller}>
            <section
              ref={photo}
              aria-label={t("photo")}
              className={styles.photo}
              {...useSwipe(
                () => go(place + 1),
                () => go(place - 1),
              )}
            >
              <div data-large-photo className={styles.frame}>
                {step?.from ? (
                  <div key={step.from.key} className={cn(styles.layer, styles.leaves)}>
                    <LargePicture item={step.from} />
                  </div>
                ) : null}
                <div
                  key={item.key}
                  className={cn(styles.layer, step && styles.comes)}
                  onAnimationEnd={({ target, currentTarget }) => {
                    // The photo before is covered now.
                    if (target === currentTarget && step) setStep({ ...step, from: null });
                  }}
                >
                  <LargePicture item={item} />
                </div>
              </div>
              <div data-late className={styles.over}>
                <Dialog.Close className={styles.back}>
                  <ArrowLeft aria-hidden />
                  {t("back")}
                </Dialog.Close>
                <span className={styles.count}>{count}</span>
              </div>
              <Caption item={item} />
            </section>
            <Words key={item.key} item={item} moves={step !== null} onCorrect={onCorrect} />
          </div>
          <Film place={place} count={count} onGo={go} />
          <p role="status" className="sr-only">
            {step ? t("status", { place: place + 1, total, name: nameOf(item) }) : null}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
