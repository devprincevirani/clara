"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useRef, type ReactNode } from "react";
import { useWideScreen } from "@/lib/use-wide-screen";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  /** Stays in view below the text. */
  footer?: ReactNode;
};

/**
 * Slides up from the bottom on a phone and in from the side on wide screens.
 * There the page beside it still works: whatever has "data-opens-details" can
 * be clicked without closing the sheet first.
 */
export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  const t = useTranslations("common");
  const opener = useRef<Element | null>(null);
  const wide = useWideScreen();

  return (
    <Dialog.Root modal={!wide} open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-ink/45" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => {
            const { target } = event;
            if (target instanceof Element && target.closest("[data-opens-details]")) {
              event.preventDefault();
            }
          }}
          onOpenAutoFocus={() => {
            opener.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener.current instanceof HTMLElement) opener.current.focus();
          }}
          className="fixed inset-x-0 bottom-0 z-30 flex max-h-[85dvh] flex-col rounded-t-panel bg-paper animate-sheet-up lg:inset-y-0 lg:left-auto lg:max-h-none lg:w-[30rem] lg:rounded-none lg:border-l lg:border-line lg:shadow-panel lg:animate-sheet-in"
        >
          <div className="flex items-start justify-between gap-4 border-b border-line py-3 pl-gutter pr-3">
            <Dialog.Title
              aria-live="polite"
              className="min-w-0 py-1.5 text-2xl font-bold leading-tight"
            >
              {title}
            </Dialog.Title>
            <Dialog.Close className="inline-flex min-h-touch shrink-0 items-center gap-1.5 rounded-control px-3 font-semibold text-action hover:bg-surface">
              <X aria-hidden className="size-5" />
              {t("close")}
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-gutter py-5">
            {children}
          </div>
          {footer ? (
            <div className="border-t border-line px-gutter py-3">{footer}</div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
