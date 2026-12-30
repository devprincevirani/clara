"use client";

import { Camera, Image as ImageIcon, LoaderCircle, TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { Link, useRouter } from "@/i18n/navigation";
import { startWithPhoto } from "../label-store";
import { PhotoButton } from "./photo-button";
import { sendPhoto, type SendResult } from "./send-photo";
import { shrinkPhoto } from "./shrink-photo";

type Problem = Exclude<SendResult["status"], "read"> | "file";

type State =
  | { step: "choose"; problem: Problem | null }
  | { step: "reading"; url: string | null };

/** Moves the keyboard and the screen reader to the part that just appeared. */
const focus = (element: HTMLElement | null) => element?.focus();

/** "readers" are the companies that may get the photo. */
export function ScanPhoto({ readers }: { readers: string[] }) {
  const t = useTranslations("photo");
  const format = useFormatter();
  const router = useRouter();
  const [state, setState] = useState<State>({ step: "choose", problem: null });
  const request = useRef<AbortController>(null);

  // Leaving the page stops the request, so no AI answer is paid for in vain.
  useEffect(() => () => request.current?.abort(), []);

  async function read(file: File) {
    const controller = new AbortController();
    request.current = controller;
    setState({ step: "reading", url: null });

    let photo: Blob;
    try {
      photo = await shrinkPhoto(file);
    } catch {
      setState({ step: "choose", problem: "file" });
      return;
    }
    if (controller.signal.aborted) return;
    const url = URL.createObjectURL(photo);
    setState({ step: "reading", url });

    const answer = await sendPhoto(photo, controller.signal);
    if (controller.signal.aborted) {
      URL.revokeObjectURL(url);
      return;
    }
    if (answer.status !== "read") {
      URL.revokeObjectURL(url);
      setState({ step: "choose", problem: answer.status });
      return;
    }
    const { text, unclear, cutOff } = answer;
    startWithPhoto(text, { unclear, cutOff }, url);
    router.push(site.links.scanCheck);
  }

  function cancel() {
    request.current?.abort();
    setState({ step: "choose", problem: null });
  }

  if (state.step === "reading") {
    return (
      <div ref={focus} tabIndex={-1} className="outline-none">
        <PageIntro
          title={t("reading")}
          body={t("readingHint", { seconds: limits.photo.seconds })}
        >
          <LoaderCircle
            aria-hidden
            className="mb-6 size-9 text-action motion-safe:animate-spin"
          />
          {state.url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server
            <img
              src={state.url}
              alt={t("alt")}
              className="mb-6 max-h-72 rounded-control border border-line"
            />
          ) : null}
          <Button variant="secondary" onClick={cancel}>
            {t("cancel")}
          </Button>
        </PageIntro>
      </div>
    );
  }

  return (
    <PageIntro title={t("title")} body={t("intro")}>
      {state.problem ? (
        <p
          ref={focus}
          tabIndex={-1}
          role="alert"
          className="mb-6 flex max-w-xl gap-2.5 rounded-control border border-notice-line bg-notice p-4 font-semibold text-notice-ink outline-none"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t(`problems.${state.problem}`)}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* A computer has no camera to open, so it shows only one button. */}
        <PhotoButton
          camera
          size="large"
          onPhoto={read}
          className="hidden pointer-coarse:inline-flex"
        >
          <Camera aria-hidden className="size-6" />
          {t("take")}
        </PhotoButton>
        <PhotoButton
          size="large"
          onPhoto={read}
          className="pointer-coarse:border pointer-coarse:border-control pointer-coarse:bg-paper pointer-coarse:text-ink"
        >
          <ImageIcon aria-hidden className="size-6" />
          {t("choose")}
        </PhotoButton>
      </div>
      <p className="mt-5 max-w-xl text-ink-soft">
        {t("privacy", { names: format.list(readers, { type: "disjunction" }) })}
      </p>
      <Link
        href={site.links.scanType}
        className="mt-3 inline-flex min-h-touch items-center font-semibold text-action underline underline-offset-4"
      >
        {t("type")}
      </Link>
    </PageIntro>
  );
}
