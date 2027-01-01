"use client";

import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { RadioCards } from "@/components/ui/radio-cards";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import type { TestAnswer } from "@/features/ai/change-prompt";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import type { PromptVersion } from "@/features/ai/prompt-repository";
import type { PhotoTry } from "@/features/ai/try-prompt";
import { Photo } from "@/features/pictures/photo";
import { shrinkPhoto } from "@/features/scan/photo/shrink-photo";
import { createTabStore } from "@/lib/tab-store";
import { useCalm } from "@/lib/use-calm";
import { useReady } from "@/lib/use-ready";
import { useUnsaved } from "@/lib/use-unsaved";
import { startPrompt, testText } from "./actions";
import { enoughPhotos, EarlierPrompts } from "./earlier-prompts";
import { LabelsStage, PhotoStage } from "./prompt-stage";
import { PromptSheet } from "./prompt-sheet";
import styles from "./prompt.module.css";
import { tryPhoto } from "./try-photo";

/** What the admin has typed and not saved yet. A reload does not lose it. */
const draftStore = createTabStore<string>("clara.prompt");

/** What the admin did last. Typing ends it. */
type Said = "saved" | "undone" | "before" | "takenOut" | "own" | "others" | "file" | "offline";

type PromptDeskProps = {
  /** The one in use first. */
  versions: PromptVersion[];
  /** The text that Clara had from the start. */
  own: string;
  /** The companies that read photos. Empty: no model is in use. */
  readers: PhotoCompany[];
};

/**
 * The prompt in use, ready to change. "Save" lets the AI read our labels first,
 * so shoppers keep the old text until a new one has passed the test.
 */
export function PromptDesk({ versions, own, readers }: PromptDeskProps) {
  const t = useTranslations("staff.prompt");
  const format = useFormatter();
  const calm = useCalm();
  const ready = useReady();
  const [busy, start] = useTransition();
  const inUse = versions[0]!;
  const before = versions[1];
  const draft = draftStore.use();
  const text = draft ?? inUse.text;
  const isChanged = text.trim() !== inUse.text.trim();
  const hasModel = readers.length > 0;

  const [by, setBy] = useState<"labels" | "photo">("labels");
  const [doing, setDoing] = useState<"testing" | "saving" | "starting">("testing");
  const [said, setSaid] = useState<Said | null>(null);
  /** What the admin had typed before another text came in its place. */
  const [kept, setKept] = useState<string | null>(null);
  /** This admin gave shoppers the text in use, and can take it back. */
  const [canUndo, setCanUndo] = useState(false);
  // An answer belongs to the text it was made with.
  const [test, setTest] = useState<{ text: string; answer: TestAnswer } | null>(null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [tried, setTried] = useState<{ text: string; inUse: string; answer: PhotoTry } | null>(null);
  const answer = test?.text === text ? test.answer : null;
  const reading = tried?.text === text && tried.inUse === inUse.text ? tried.answer : null;
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const line = useRef<HTMLParagraphElement>(null);

  useUnsaved(isChanged, t("leave"));
  const lastInUse = useRef(inUse.id);
  useEffect(() => {
    if (lastInUse.current === inUse.id) return;
    lastInUse.current = inUse.id;
    // Saved, so it is no draft any more.
    if (draft?.trim() === inUse.text.trim()) draftStore.save(null);
  }, [inUse, draft]);
  useEffect(() => {
    if (!answer && !reading) return;
    // On a phone the answer moves to the top. Beside the text, all of it fits.
    const beside = window.matchMedia("(min-width: 64rem)").matches;
    const target = beside ? panel.current : stage.current?.querySelector("[data-answer]");
    target?.scrollIntoView({
      block: beside ? "nearest" : "start",
      behavior: calm ? "auto" : "smooth",
    });
  }, [answer, reading, calm]);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);

  const fill = (next: string) =>
    draftStore.save(next.trim() === inUse.text.trim() ? null : next);

  function type(next: string) {
    fill(next);
    setSaid(null);
    setKept(null);
    setCanUndo(false);
  }

  /** Puts another text in the place of the typed one, which can come back. */
  function replace(next: string, words: Said) {
    setKept(isChanged ? text : null);
    fill(next);
    setSaid(words);
    setCanUndo(false);
  }

  /** On a phone the label is not on the screen while you write. */
  const showStage = () =>
    stage.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });

  /** One thing at a time. A lost connection never looks like an answer. */
  function work(what: typeof doing, task: () => Promise<void>) {
    if (busy) return;
    setDoing(what);
    setSaid(null);
    // The pressed button is off for now. From here, Tab leads to the next one.
    line.current?.focus({ preventScroll: true });
    start(async () => {
      try {
        await task();
      } catch {
        start(() => setSaid("offline"));
      }
    });
  }

  async function readLabels(next: string) {
    setBy("labels");
    setTest(null);
    showStage();
    const answer = await testText(next);
    start(() => {
      setTest({ text: next, answer });
      if (answer.status === "changed") setSaid("others");
    });
    return answer;
  }

  /** Gives a text to shoppers. One without an id, or without all tests, is tested first. */
  function give(next: string, id: string | null, done: () => void) {
    work(id ? "starting" : "saving", async () => {
      let result = id ? await startPrompt(id, inUse.id) : "testFirst";
      if (result === "testFirst") {
        setDoing("saving");
        draftStore.save(next);
        const answer = await readLabels(next);
        if (answer.status !== "passed") return;
        result = await startPrompt(answer.id, inUse.id);
      }
      start(() => {
        if (result === "used") done();
        else setSaid("others");
      });
    });
  }

  const save = () =>
    give(text, answer?.status === "passed" ? answer.id : null, () => {
      // Undo brings the old text to shoppers. This one stays in the box.
      setKept(text);
      setSaid("saved");
      setCanUndo(true);
    });

  const undo = (version: PromptVersion) =>
    give(version.text, version.id, () => {
      draftStore.save(kept);
      setSaid(kept === null ? "before" : "undone");
      setKept(null);
      setCanUndo(false);
    });

  function putBack(version: PromptVersion) {
    setKept(isChanged ? text : null);
    window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    give(version.text, version.id, () => {
      draftStore.save(version.text);
      setSaid("saved");
      setCanUndo(true);
    });
  }

  function read(blob: Blob) {
    setTried(null);
    showStage();
    work("testing", async () => {
      const answer = await tryPhoto(blob, text);
      start(() => setTried({ text, inUse: inUse.text, answer }));
    });
  }

  async function choose(file: File) {
    if (busy) return;
    setSaid(null);
    try {
      const { photo: blob } = await shrinkPhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      read(blob);
    } catch {
      setSaid("file");
    }
  }

  /** What happens now, in one line. */
  function words() {
    if (busy) return t(`now.${doing}`, { seconds: limits.aiSeconds });
    if (said) return t(`now.${said}`);
    if (!hasModel) return t("now.noModel");
    if (by === "photo" && reading?.status === "read") {
      return isChanged ? t("now.photoChanged") : t("now.photo");
    }
    if (by === "labels" && answer?.status === "passed") {
      return isChanged ? t("now.passed") : t("now.passedSame");
    }
    if (by === "labels" && answer) return isChanged ? t("now.failed") : t("now.failedSame");
    return isChanged ? t("now.changed") : t("now.same");
  }

  const isOff = !ready || busy;

  /** The button for going back. What it takes back depends on what you did last. */
  const back =
    canUndo && before && !isChanged
      ? "undo"
      : kept !== null && kept.trim() !== text.trim()
        ? "bringBack"
        : "reset";
  function goBack() {
    if (back === "undo" && before) undo(before);
    else if (back === "bringBack" && kept !== null) type(kept);
    else replace(inUse.text, "takenOut");
  }

  return (
    <div data-night-page className={styles.page}>
      <div className={styles.desk}>
        <Photo name="cocoa" crop="full" eager />
        <div className={styles.top}>
          <h1 className="text-title max-sm:text-[2.875rem]">{t("title")}</h1>
          <p>
            {t("intro")}{" "}
            <b>
              {inUse.since === null
                ? t("ownInUse")
                : t("since", {
                    date: format.dateTime(inUse.since, { day: "numeric", month: "long" }),
                    name: inUse.by ?? t("someone"),
                  })}{" "}
              {inUse.photos.all >= enoughPhotos ? t("unread", inUse.photos) : null}
            </b>
          </p>
        </div>

        <PromptSheet
          text={text}
          own={own}
          onChange={type}
          onOwn={() => replace(own, "own")}
          ready={!isOff}
        />

        <section ref={panel} className={styles.try} aria-labelledby="try-title">
          <h2 id="try-title" className="sr-only">
            {t("try.title")}
          </h2>
          <RadioCards
            name="try-with"
            legend={t("try.with")}
            options={[
              { value: "labels", label: t("try.labels"), hint: t("try.labelsHint") },
              { value: "photo", label: t("try.photo"), hint: t("try.photoHint") },
            ]}
            value={by}
            onChange={setBy}
          />
          <div ref={stage} className={styles.stage} data-busy={busy && doing !== "starting"}>
            {by === "labels" ? (
              <LabelsStage answer={answer} />
            ) : (
              <PhotoStage
                url={photo?.url ?? null}
                answer={reading}
                isChanged={isChanged}
                readers={readers}
                ready={!isOff}
                onChoose={choose}
                onAgain={() => photo && read(photo.blob)}
              />
            )}
          </div>
        </section>

        <div data-bottom-bar className={styles.bar}>
          {/* Always there, so that a screen reader hears every change. */}
          <p ref={line} role="status" tabIndex={-1}>
            {words()}
          </p>
          <div>
            <Button
              size="large"
              variant="secondary"
              disabled={isOff || (back === "reset" && !isChanged)}
              onClick={goBack}
            >
              {t(back)}
            </Button>
            {hasModel ? (
              <Button
                size="large"
                variant="secondary"
                disabled={isOff || !text.trim()}
                onClick={() => work("testing", async () => void (await readLabels(text)))}
              >
                {t("test")}
              </Button>
            ) : (
              <Button asChild size="large" variant="secondary">
                <Link href={site.links.aiSettings}>{t("chooseModel")}</Link>
              </Button>
            )}
            <Button
              size="large"
              disabled={isOff || !hasModel || !isChanged || !text.trim()}
              onClick={save}
            >
              {t("save")}
            </Button>
          </div>
        </div>
      </div>
      <EarlierPrompts versions={versions} ready={!isOff} onPutBack={putBack} />
    </div>
  );
}
