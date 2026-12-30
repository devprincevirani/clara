"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useReady } from "@/lib/use-ready";
import { cn } from "@/lib/cn";
import { LabelForm } from "../scan/label-form";
import { useScan } from "../scan/photo/scan-provider";
import { photoGrid, PhotoButtons } from "../scan/photo/scan-screen";
import { usePhotoDrop } from "../scan/photo/use-photo-drop";

/** "readers" are the companies that may get the photo. Empty: only typing. */
export function StartBlock({ readers }: { readers: string[] }) {
  const t = useTranslations("photo");
  const format = useFormatter();
  const ready = useReady();
  const { read, typing, setTyping } = useScan();
  const holding = usePhotoDrop(read);

  if (readers.length === 0) {
    return (
      <div className="mt-8 max-w-xl space-y-5">
        <p className="font-semibold">{t("none")}</p>
        <LabelForm />
      </div>
    );
  }

  return (
    <div className="mt-8 max-w-xl">
      <div
        className={cn(
          photoGrid,
          "rounded-panel outline-2 outline-offset-8 outline-transparent transition-[outline-color]",
          holding && "outline-dashed outline-action",
        )}
      >
        <PhotoButtons onPhoto={read} />
        <Button
          variant="secondary"
          size="large"
          disabled={!ready}
          aria-expanded={typing}
          onClick={() => setTyping(!typing)}
        >
          {t("type")}
        </Button>
      </div>
      <p className="mt-4 hidden pointer-fine:block">{t("drop")}</p>
      <p className="mt-4 text-ink-soft pointer-fine:mt-1">
        {t("privacy", { names: format.list(readers, { type: "disjunction" }) })}
      </p>
      {typing ? (
        <div className="mt-6">
          <LabelForm focus />
        </div>
      ) : null}
    </div>
  );
}
