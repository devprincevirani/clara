"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { checkRecord, uncheckRecord } from "@/features/ingredients/records/actions";
import { useSwipe } from "@/features/pictures/use-swipe";
import { cn } from "@/lib/cn";
import { useReview, type News } from "./review-provider";
import styles from "./review.module.css";

/** Nobody can read a record so fast. It was a second tap on the one before. */
const tooFast = 700;

type ReviewProps = {
  slug: string;
  name: string;
  version: string;
  hasSource: boolean;
  /** "Checked by Asha on 30 December 2026", or null. */
  checkedBy: string | null;
  checked: number;
  total: number;
  /** The records that are not checked yet, on both sides. */
  next: string | null;
  previous: string | null;
  card: ReactNode;
  /** The pictures of the records that come next. They lie behind the card. */
  behind: ReactNode;
  /** The documents, and where to look in them. */
  sources: ReactNode;
  /** "sources" has each sentence beside the words of its source. */
  hasPairs: boolean;
  /** The button to the source, for screens where "sources" can be far away. */
  openSource: ReactNode;
  /** Takes the place of all this after the last check. */
  finished: ReactNode;
};

/**
 * One record on top of the stack: read it, open the source, compare, one tap.
 * Then the next one comes by itself.
 */
export function Review(props: ReviewProps) {
  const { slug, name, version, hasSource, checkedBy, checked, total, next, previous } = props;
  const t = useTranslations("staff.record");
  const router = useRouter();
  const { step, setStep, news, setNews, hasWritten } = useReview();
  const [problem, setProblem] = useState<"changed" | "no-source" | "failed" | null>(null);
  const [pending, startWork] = useTransition();
  const screen = useRef<HTMLDivElement>(null);
  const cameAt = useRef(0);
  const goingTo = useRef<string | null>(null);

  // After a reload or the Back button the last step is an old one.
  const arrives = step?.to === slug ? step : null;
  const canMatch = hasSource && checkedBy === null;
  const isFinished = checked === total && news?.what === "checked";

  // The name gets the focus, never the button: the next text is not read yet.
  useEffect(() => {
    if (!arrives) return;
    cameAt.current = performance.now();
    // Next.js leaves the page where it is when its top is nearly in sight.
    window.scrollTo({ top: 0, behavior: "instant" });
    screen.current?.querySelector<HTMLElement>("article h1")?.focus({ preventScroll: true });
    // Only when the record comes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  function go(to: string | null, direction: "next" | "previous", said: News | null = null) {
    if (!to || goingTo.current === to) return;
    goingTo.current = to;
    startTransition(() => {
      setNews(said);
      setStep({ to, direction, leaving: props.card, checked });
      router.push(site.links.record(to));
    });
  }

  /** Sends something to the server. The person hears when it did not work. */
  function work(send: () => Promise<void>) {
    if (pending) return;
    setProblem(null);
    startWork(async () => {
      try {
        await send();
      } catch (error) {
        unstable_rethrow(error);
        startTransition(() => setProblem("failed"));
      }
    });
  }

  function check() {
    if (arrives && performance.now() - cameAt.current < tooFast) return;
    work(async () => {
      const answer = await checkRecord(slug, version);
      if (answer === "missing") return;
      if (answer !== "checked") {
        window.scrollTo({ top: 0, behavior: "instant" });
        return startTransition(() => {
          setNews(null);
          setProblem(answer);
        });
      }
      hasWritten();
      const said = { what: "checked", slug, name } as const;
      if (next) return go(next, "next", said);
      startTransition(() => {
        setNews(said);
        router.refresh();
      });
    });
  }

  function undo(what: string) {
    work(async () => {
      await uncheckRecord(what);
      if (what !== slug) return go(what, "previous");
      startTransition(() => setNews(null));
    });
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight") go(next, "next");
    if (event.key === "ArrowLeft") go(previous, "previous");
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  const swipe = useSwipe(
    () => go(next, "next"),
    () => go(previous, "previous"),
  );

  const said = problem
    ? t(checkedBy && problem === "changed" ? "problems.checked" : `problems.${problem}`)
    : news?.what === "checked"
      ? t("isChecked", { name: news.name })
      : news?.slug === slug
        ? t(news.what)
        : null;

  return (
    <div
      ref={screen}
      data-night-page
      data-direction={arrives?.direction}
      className={styles.review}
      {...swipe}
      onPointerDown={(event: PointerEvent) => {
        // With a mouse, people mark words. A finger can swipe everywhere.
        if (event.pointerType !== "mouse") swipe.onPointerDown(event);
      }}
    >
      {isFinished ? (
        props.finished
      ) : (
        <div className={styles.sides} data-pairs={props.hasPairs || undefined}>
          <div className={styles.stack}>
            {props.behind}
            {arrives?.leaving ? (
              <div inert aria-hidden className={styles.leaves}>
                {arrives.leaving}
              </div>
            ) : null}
            <article
              key={slug}
              className={cn(styles.top, arrives && styles.comes)}
              onAnimationEnd={({ target, currentTarget }) => {
                // The card before is away now.
                if (target === currentTarget && arrives) setStep({ ...arrives, leaving: null });
              }}
            >
              {props.card}
            </article>
          </div>
          {props.sources}
        </div>
      )}

      <div className={styles.foot}>
        <i
          aria-hidden
          className={styles.line}
          style={
            {
              "--from": (arrives?.checked ?? checked) / total,
              "--to": checked / total,
            } as CSSProperties
          }
        />
        <div className={styles.state}>
          <p className={styles.count}>{t("count", { checked, total })}</p>
          <p role="status" className={problem ? styles.problem : undefined}>
            {said ?? checkedBy}
          </p>
          {news?.what === "checked" && !problem ? (
            <button
              type="button"
              aria-label={t("undoCheck", { name: news.name })}
              className={styles.undo}
              onClick={() => undo(news.slug)}
            >
              {t("undo")}
            </button>
          ) : null}
        </div>
        {isFinished ? (
          <div data-bottom-bar className={styles.bar} data-one>
            <Button asChild size="large">
              <Link href={site.links.staff}>{t("toStart")}</Link>
            </Button>
          </div>
        ) : (
          <div data-bottom-bar className={styles.bar} data-compare={canMatch || undefined}>
            {canMatch ? props.openSource : null}
            <MainButton
              slug={slug}
              next={next}
              hasSource={hasSource}
              isChecked={checkedBy !== null}
              pending={pending}
              onCheck={check}
              onNext={() => go(next, "next")}
            />
            <Button asChild variant="secondary" size="large">
              <Link href={site.links.recordChange(slug)}>{t("change")}</Link>
            </Button>
            {checkedBy ? (
              <Button
                variant="secondary"
                size="large"
                aria-disabled={pending || undefined}
                onClick={() => undo(slug)}
              >
                {t("takeBack")}
              </Button>
            ) : next ? (
              <Button variant="secondary" size="large" onClick={() => go(next, "next")}>
                {t("later")}
              </Button>
            ) : (
              <Button asChild variant="secondary" size="large">
                <Link href={site.links.staff}>{t("later")}</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

type MainButtonProps = Pick<ReviewProps, "slug" | "hasSource" | "next"> & {
  isChecked: boolean;
  pending: boolean;
  onCheck: () => void;
  onNext: () => void;
};

/** The one thing to do with this record now. */
function MainButton({ slug, hasSource, next, isChecked, pending, onCheck, onNext }: MainButtonProps) {
  const t = useTranslations("staff.record");
  if (isChecked) {
    return next ? (
      <Button size="large" onClick={onNext}>
        {t("next")}
      </Button>
    ) : (
      <Button asChild size="large">
        <Link href={site.links.staff}>{t("toStart")}</Link>
      </Button>
    );
  }
  if (!hasSource) {
    return (
      <Button asChild size="large">
        <Link href={site.links.recordChange(slug)}>{t("addSource")}</Link>
      </Button>
    );
  }
  return (
    // Not "disabled", because then the keyboard would lose its place.
    <Button size="large" aria-disabled={pending || undefined} onClick={onCheck}>
      {t("matches")}
    </Button>
  );
}
