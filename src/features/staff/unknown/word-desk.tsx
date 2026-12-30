"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { unstable_rethrow, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import {
  addName,
  ignoreWord,
  removeName,
  restoreWord,
} from "@/features/ingredients/records/actions";
import { Photo } from "@/features/pictures/photo";
import { cn } from "@/lib/cn";
import { useCalm } from "@/lib/use-calm";
import { useReady } from "@/lib/use-ready";
import { AnswerLine } from "./answer-line";
import { RecordPicker, type PickerRecord } from "./record-picker";
import styles from "./unknown.module.css";
import { useNumberKeys } from "./use-number-keys";
import { WordList } from "./word-list";
import { WordSlips, type Way } from "./word-slips";
import type { Said, UnknownWord } from "./words";

type WordDeskProps = {
  words: UnknownWord[];
  records: PickerRecord[];
  /** The record that somebody has just written for a word. */
  written: { slug: string; name: string } | null;
  /** The next record to check, for the time when no word is left. */
  nextRecord: string | null;
};

/** Always the same ones, so that they never look like a proposal for a word. */
const recordPhotos = ["salt", "peanut", "flour", "caramel"] as const;

/** The ids from this one on, and then the ones before it. */
function startWith(id: string | null, words: UnknownWord[]) {
  const ids = words.map((word) => word.id);
  const at = Math.max(0, ids.indexOf(id ?? ""));
  return [...ids.slice(at), ...ids.slice(0, at)];
}

/** One word at a time, with three answers. The next one comes by itself. */
export function WordDesk({ words, records, written, nextRecord }: WordDeskProps) {
  const t = useTranslations("staff.unknown");
  const calm = useCalm();
  const ready = useReady();
  const [busy, start] = useTransition();
  // A link may ask for one word: "?word=".
  const asked = useSearchParams().get("word");
  // An answered word leaves "words", so the next one in this order is on top.
  const [order, setOrder] = useState(() => startWith(asked, words));
  const [way, setWay] = useState<Way>("aside");
  const [said, setSaid] = useState<Said | null>(written && { kind: "written", ...written });
  const [picking, setPicking] = useState(false);
  const [taken, setTaken] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** The next word gets the focus, because the pressed button is gone or far. */
  const focusWord = useRef(false);
  const write = useRef<HTMLAnchorElement>(null);
  const same = useRef<HTMLButtonElement>(null);

  const byId = new Map(words.map((word) => [word.id, word]));
  const word = order.map((id) => byId.get(id)).find(Boolean) ?? words[0];

  const id = word?.id;
  const writeLink = `${site.links.recordNew}?word=${id}`;
  useEffect(() => {
    if (!focusWord.current) return;
    focusWord.current = false;
    heading.current?.focus({ preventScroll: true });
  }, [id]);

  /** Sends one answer. The new list arrives together with what we say. */
  function answer(next: Way, send: () => Promise<Said | null>) {
    if (busy) return;
    start(async () => {
      let result: Said | null;
      try {
        result = await send();
      } catch (error) {
        unstable_rethrow(error);
        result = { kind: "failed" };
      }
      start(() => {
        setWay(next);
        if (result) {
          setSaid(result);
          setPicking(false);
        }
      });
    });
  }

  function choose(id: string) {
    setWay("aside");
    setOrder(startWith(id, words));
    if (id === word?.id) heading.current?.focus({ preventScroll: true });
    else focusWord.current = true;
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }

  const ignore = (which: UnknownWord) =>
    answer("ignored", async () => ({
      kind: (await ignoreWord(which.id)) ? "ignored" : "gone",
      word: which,
    }));

  const giveTo = (which: UnknownWord, { slug, name }: PickerRecord) =>
    answer("named", async () => {
      setTaken(null);
      const result = await addName(slug, which.id);
      if (result.status === "taken") {
        // The picker stays open and says it.
        setTaken(result.by);
        return null;
      }
      return result.status === "added"
        ? { kind: "named", word: which, name, slug }
        : { kind: "gone", word: which };
    });

  function undo() {
    if (said?.kind !== "named" && said?.kind !== "ignored") return;
    const last = said;
    answer("back", async () => {
      await (last.kind === "named"
        ? removeName(last.slug, last.word.id)
        : restoreWord(last.word.id));
      setOrder((now) => [last.word.id, ...now]);
      return { kind: "back", word: last.word };
    });
    // The button goes away, so the focus needs another place.
    focusWord.current = true;
  }

  useNumberKeys(Boolean(word) && !picking && !busy, [
    () => write.current?.click(),
    () => setPicking(true),
    () => word && ignore(word),
  ]);

  if (!word) {
    return (
      <PageIntro title={t("empty.title")} body={t("empty.body")}>
        <AnswerLine said={said} onUndo={undo} className={styles.saidLast} />
        <div className="flex flex-wrap gap-3">
          {nextRecord ? (
            <Button asChild size="large" className="max-sm:w-full">
              <Link href={site.links.record(nextRecord)}>{t("empty.next")}</Link>
            </Button>
          ) : null}
          <Button
            asChild
            size="large"
            variant={nextRecord ? "secondary" : "primary"}
            className="max-sm:w-full"
          >
            <Link href={site.links.staff}>{t("empty.home")}</Link>
          </Button>
        </div>
      </PageIntro>
    );
  }

  return (
    <div data-night-page className={styles.desk}>
      <div className={styles.work}>
        <h1 className={styles.title}>{t("title", { count: words.length })}</h1>
        <WordSlips word={word} way={way} heading={heading} />
        <div role="group" aria-label={t("answers")} className={styles.answers}>
          <Button asChild size="large" className={styles.answer}>
            <Link
              ref={write}
              href={writeLink}
              // The Back button of the form then leads to this word.
              onClick={() => window.history.replaceState(null, "", `?word=${word.id}`)}
            >
              <span className={styles.hint}>{t("writeHint")}</span>
              {t("write")} <kbd aria-hidden>1</kbd>
            </Link>
          </Button>
          <Button
            ref={same}
            size="large"
            variant="secondary"
            disabled={!ready}
            aria-haspopup="dialog"
            onClick={() => setPicking(true)}
            className={cn(styles.answer, styles.withPhotos)}
          >
            <span className={styles.photos}>
              {recordPhotos.map((name) => (
                <span key={name}>
                  <Photo name={name} eager />
                </span>
              ))}
            </span>
            {t("same")} <kbd aria-hidden>2</kbd>
          </Button>
          <Button
            size="large"
            variant="secondary"
            disabled={!ready}
            onClick={() => ignore(word)}
            className={styles.answer}
          >
            <span className={styles.hint}>{t("ignoreHint")}</span>
            {t("ignore")} <kbd aria-hidden>3</kbd>
          </Button>
        </div>
        <div className={styles.foot}>
          {said ? null : <p className={styles.keys}>{t("keys")}</p>}
          <AnswerLine said={said} onUndo={undo} next={word.sample} />
        </div>
      </div>
      <WordList words={words} at={word.id} onChoose={choose} />
      <RecordPicker
        open={picking}
        word={word}
        records={records}
        busy={busy}
        taken={taken}
        writeLink={writeLink}
        onPick={(record) => giveTo(word, record)}
        onClose={() => {
          setPicking(false);
          setTaken(null);
        }}
        onClosed={() => same.current?.focus({ preventScroll: true })}
      />
    </div>
  );
}
