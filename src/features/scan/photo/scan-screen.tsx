"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { useFollow } from "@/features/pictures/use-follow";
import { cn } from "@/lib/cn";
import { placePhoto, startView } from "../check/photo-place";
import { otherWay, PhotoButtons } from "./photo-buttons";
import styles from "./scan-screen.module.css";
import type { SendResult } from "./send-photo";

/** The photo of the shopper in this tab, with its size in pixels. */
export type ScanPhoto = { url: string; width: number; height: number };

export type ScanState = {
  /** Null while the screen is open. Otherwise why it was left. */
  left: "cancel" | "answer" | "typing" | null;
  /** Null until the browser has made the photo smaller. */
  photo: ScanPhoto | null;
  problem: Exclude<SendResult["status"], "read"> | "file" | null;
  /** The photos that one shopper may send in a day, when they are used up. */
  max?: number;
};

type ScanScreenProps = {
  state: ScanState;
  onPhoto: (photo: File) => void;
  onClose: () => void;
  onType: () => void;
};

/**
 * Where the photo goes when the answer has come: to its place on the next
 * page. When that page does not show it, it comes closer and fades away.
 */
function flyTo(sheet: HTMLElement, photo: ScanPhoto) {
  const frame = document.querySelector("[data-label-photo]")?.getBoundingClientRect();
  if (!frame?.width || !frame.height) return;
  // Without the tilt. A turned sheet would give a wrong place here.
  const scene = sheet.offsetParent!.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = sheet;
  const left = scene.left + sheet.offsetLeft - width / 2;
  const top = scene.top + sheet.offsetTop - height / 2;

  const to = placePhoto(startView(photo, frame), photo, frame);
  const scale = to.width / width;
  const x = frame.left + to.left - left;
  const y = frame.top + to.top - top;
  const cut = (pixels: number) => `${Math.max(0, pixels / scale)}px`;
  sheet.style.setProperty("--lands", "1");
  sheet.style.setProperty("--fly", `translate(${x}px, ${y}px) scale(${scale})`);
  // Only the part that the next page shows.
  sheet.style.setProperty(
    "--cut",
    `inset(${[
      cut(-to.top),
      cut(to.left + to.width - frame.width),
      cut(to.top + to.height - frame.height),
      cut(-to.left),
    ].join(" ")})`,
  );
}

/** The photo lies in space while a light moves over it. */
function Sheet({ photo, left, problem }: ScanState) {
  const t = useTranslations("photo");
  const sheet = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (left === "answer" && photo && sheet.current) flyTo(sheet.current, photo);
  }, [left, photo]);

  const image = (alt: string) =>
    photo ? (
      // eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server
      <img src={photo.url} alt={alt} />
    ) : null;

  return (
    <div
      // The photo comes in as a new sheet. Before that an empty one waits.
      key={photo?.url ?? "empty"}
      ref={sheet}
      className={cn(styles.sheet, !photo && styles.empty)}
      style={
        photo
          ? ({
              "--ratio": photo.width / photo.height,
              "--pixels": photo.width,
            } as CSSProperties)
          : undefined
      }
    >
      <div className={styles.lean}>
        <div className={styles.sway}>
          <div className={styles.paper}>
            {image(t("alt"))}
            <div className={cn(styles.shade, problem && styles.still)} />
            {problem ? null : <div className={styles.lamp}>{image("")}</div>}
          </div>
          {problem ? null : (
            <div aria-hidden className={styles.beam}>
              <span className={styles.glow} />
              <span className={styles.line} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The room around the photo. It leans when the mouse or a finger moves. */
function Space({ children }: { children: ReactNode }) {
  const scene = useFollow<HTMLDivElement>();
  return (
    <div ref={scene} className={styles.scene}>
      {children}
    </div>
  );
}

/** Lies over the page while a photo is read, or when that did not work. */
export function ScanScreen({ state, onPhoto, onClose, onType }: ScanScreenProps) {
  const t = useTranslations("photo");
  const common = useTranslations("common");
  const { left, problem, max = 0 } = state;
  /** Another photo does not help today, but typing does. */
  const usedUp = problem === "visitorLimit" || problem === "addressLimit";
  const heading = useRef<HTMLHeadingElement>(null);
  /** Closed by the shopper: the keyboard goes back to the button it came from. */
  const opener = useRef<Element | null>(null);

  return (
    <Dialog.Root open={left === null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            opener.current = document.activeElement;
            heading.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // The next page may already have a card open with the keyboard in it.
            if (left === "answer" && document.activeElement !== document.body) return;
            const target =
              left === "cancel"
                ? opener.current
                : document.getElementById(left === "typing" ? "label" : "content");
            if (target instanceof HTMLElement) target.focus({ preventScroll: true });
          }}
          data-left={left}
          className={cn("night", styles.screen)}
        >
          <Space>
            <Sheet {...state} />
          </Space>
          <div className={styles.logo}>
            <Logo />
          </div>
          <div className={styles.words}>
            <Dialog.Title ref={heading} tabIndex={-1} className={styles.title}>
              {t(usedUp ? "usedUpTitle" : problem ? "problemTitle" : "reading")}
            </Dialog.Title>
            {problem ? (
              <>
                <p role="alert" className={styles.problem}>
                  <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t(`problems.${problem}`, { max })}
                </p>
                <div className={styles.ways}>
                  {usedUp ? null : <PhotoButtons onPhoto={onPhoto} />}
                  <Button
                    variant={usedUp ? "primary" : "secondary"}
                    size="large"
                    onClick={onType}
                    className={usedUp ? undefined : otherWay}
                  >
                    {t("type")}
                  </Button>
                </div>
                <button type="button" onClick={onClose} className={styles.close}>
                  {common("close")}
                </button>
              </>
            ) : (
              <>
                <p className={styles.hint}>
                  {t("readingHint", { seconds: limits.photo.seconds })} {t("notKept")}
                </p>
                <Button
                  variant="secondary"
                  size="large"
                  onClick={onClose}
                  className="mt-6 max-sm:w-full"
                >
                  {t("cancel")}
                </Button>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
