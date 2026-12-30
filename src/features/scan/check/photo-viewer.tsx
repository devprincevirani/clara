"use client";

import { X, ZoomIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";

/** The photo beside the list. A tap shows it large enough to read. */
export function PhotoViewer({ url }: { url: string }) {
  const t = useTranslations("check");
  const common = useTranslations("common");
  // eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server
  const photo = (className: string) => <img src={url} alt={t("photo")} className={className} />;

  return (
    <Dialog.Root>
      <Dialog.Trigger className="group block w-full cursor-zoom-in overflow-hidden rounded-control border border-line bg-surface text-left">
        {photo("mx-auto max-h-[45dvh] w-full object-contain lg:max-h-[70dvh]")}
        <span className="flex min-h-touch items-center justify-center gap-2 border-t border-line bg-paper font-semibold text-action group-hover:bg-surface">
          <ZoomIn aria-hidden className="size-5" />
          {t("enlarge")}
        </span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-30 flex flex-col bg-paper"
        >
          <div className="flex items-center justify-between gap-4 border-b border-line py-2 pl-gutter pr-3">
            <Dialog.Title className="text-xl font-bold">{t("photo")}</Dialog.Title>
            <Dialog.Close className="inline-flex min-h-touch items-center gap-1.5 rounded-control px-3 font-semibold text-action hover:bg-surface">
              <X aria-hidden className="size-5" />
              {common("close")}
            </Dialog.Close>
          </div>
          {/* Wider than the screen, so that small print is readable. */}
          <div tabIndex={0} className="flex-1 overflow-auto bg-surface">
            {photo("w-[250%] max-w-none sm:w-[150%] lg:w-full")}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
