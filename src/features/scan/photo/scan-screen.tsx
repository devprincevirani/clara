"use client";

import { Camera, Image as ImageIcon, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { PhotoButton } from "./photo-button";
import type { SendResult } from "./send-photo";

export type ScanState =
  | { step: "idle" }
  | { step: "reading"; url: string | null }
  | { step: "problem"; problem: Exclude<SendResult["status"], "read"> | "file" };

/** On a phone the camera has a full row, the two other ways share one. */
export const photoGrid =
  "grid w-full grid-cols-2 gap-3 *:px-2 *:text-body sm:flex sm:w-auto sm:flex-wrap sm:*:px-7 sm:*:text-lg";

type ScanScreenProps = {
  state: ScanState;
  title: string;
  onPhoto: (photo: File) => void;
  onClose: () => void;
  onType: () => void;
};

function Reading({ url }: { url: string | null }) {
  const t = useTranslations("photo");

  return (
    <div className="relative mx-auto overflow-hidden rounded-control border border-line bg-surface">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server
        <img src={url} alt={t("alt")} className="block max-h-[55dvh] w-auto max-w-full" />
      ) : (
        <div className="h-48 w-72 max-w-full" />
      )}
      <span
        aria-hidden
        className="absolute inset-x-0 h-1 -translate-y-1/2 bg-action shadow-[0_0_20px_2px_var(--color-action)] motion-safe:animate-read"
      />
    </div>
  );
}

/** Lies over the page while a photo is read, or when that did not work. */
export function ScanScreen({ state, title, onPhoto, onClose, onType }: ScanScreenProps) {
  const t = useTranslations("photo");
  const heading = useRef<HTMLHeadingElement>(null);
  const common = useTranslations("common");
  /** Closed by the shopper: the keyboard goes back to the button it came from. */
  const opener = useRef<Element | null>(null);
  const closedByShopper = useRef(false);

  function close() {
    closedByShopper.current = true;
    onClose();
  }

  return (
    <Dialog.Root open={state.step !== "idle"} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            closedByShopper.current = false;
            opener.current = document.activeElement;
            heading.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = closedByShopper.current
              ? opener.current
              : document.getElementById("content");
            if (target instanceof HTMLElement) target.focus({ preventScroll: true });
          }}
          className="fixed inset-0 z-40 overflow-y-auto bg-paper"
        >
          <div className="mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center gap-6 px-gutter py-8 text-center">
            <Dialog.Title
              ref={heading}
              tabIndex={-1}
              className="text-title font-bold outline-none"
            >
              {title}
            </Dialog.Title>
            {state.step === "reading" ? (
              <>
                <Reading url={state.url} />
                <p className="text-lg text-ink-soft">
                  {t("readingHint", { seconds: limits.photo.seconds })}
                </p>
                <Button variant="secondary" size="large" onClick={close}>
                  {t("cancel")}
                </Button>
              </>
            ) : null}
            {state.step === "problem" ? (
              <>
                <p
                  role="alert"
                  className="flex max-w-xl gap-2.5 rounded-control border border-notice-line bg-notice p-4 text-left font-semibold text-notice-ink"
                >
                  <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t(`problems.${state.problem}`)}
                </p>
                <div className={photoGrid}>
                  <PhotoButtons onPhoto={onPhoto} />
                  <Button variant="secondary" size="large" onClick={onType}>
                    {t("type")}
                  </Button>
                </div>
                <Button variant="secondary" onClick={close}>
                  {common("close")}
                </Button>
              </>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * A phone can open its camera at once. A computer has only the second button.
 * Stands in "photoGrid", together with the button for typing.
 */
export function PhotoButtons({ onPhoto }: { onPhoto: (photo: File) => void }) {
  const t = useTranslations("photo");

  return (
    <>
      <PhotoButton
        camera
        size="large"
        onPhoto={onPhoto}
        className="hidden pointer-coarse:col-span-2 pointer-coarse:inline-flex"
      >
        <Camera aria-hidden className="size-6" />
        {t("take")}
      </PhotoButton>
      <PhotoButton
        size="large"
        onPhoto={onPhoto}
        className="pointer-coarse:border pointer-coarse:border-control pointer-coarse:bg-paper pointer-coarse:text-ink pointer-coarse:hover:bg-surface"
      >
        <ImageIcon aria-hidden className="hidden size-6 sm:block" />
        {t("choose")}
      </PhotoButton>
    </>
  );
}
