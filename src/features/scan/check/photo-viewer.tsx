"use client";

import { X, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { useBackCloses } from "@/lib/use-back-closes";
import type { PhotoView } from "./photo-place";
import { ZoomPhoto } from "./zoom-photo";

/** A little picture of the photo. A tap shows it large, and it can be zoomed. */
export function PhotoViewer({ url }: { url: string }) {
  const t = useTranslations("check");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PhotoView | null>(null);
  useBackCloses(open, () => setOpen(false));

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label={t("enlarge")}
        className="relative block size-20 cursor-zoom-in overflow-hidden rounded-control border border-control bg-paper"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server */}
        <img src={url} alt={t("photo")} className="size-full object-cover" />
        <span className="absolute right-1 bottom-1 rounded-md bg-paper p-1 text-ink">
          <ZoomIn aria-hidden className="size-4" />
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content
          aria-describedby={undefined}
          className="night fixed inset-0 z-30 flex flex-col"
        >
          <div className="flex items-center justify-between gap-4 py-2 pr-3 pl-gutter">
            <Dialog.Title className="text-2xl">{t("photo")}</Dialog.Title>
            <Dialog.Close className="inline-flex min-h-touch items-center gap-1.5 rounded-control px-3 font-semibold hover:bg-surface">
              <X aria-hidden className="size-5" />
              {common("close")}
            </Dialog.Close>
          </div>
          <ZoomPhoto url={url} view={view} onView={setView} className="flex-1" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
