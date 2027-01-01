"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import { cn } from "@/lib/cn";
import { useReady } from "@/lib/use-ready";
import { LabelForm } from "../scan/label-form";
import { otherWay, PhotoButtons } from "../scan/photo/photo-buttons";
import { PhotoPrivacy } from "../scan/photo/photo-privacy";
import { useScan } from "../scan/photo/scan-provider";
import { usePhotoDrop } from "../scan/photo/use-photo-drop";
import styles from "./home.module.css";

/** "readers" are the companies that may get the photo. Empty: only typing. */
export function StartBlock({ readers }: { readers: PhotoCompany[] }) {
  const t = useTranslations("photo");
  const ready = useReady();
  const { read, typing, setTyping } = useScan();
  const holding = usePhotoDrop(read);

  if (readers.length === 0) {
    return (
      <>
        <p className={cn(styles.notes, "font-semibold text-ink")}>{t("none")}</p>
        <div data-typing className={styles.paper}>
          <LabelForm />
        </div>
      </>
    );
  }

  return (
    <>
      {/* On a phone these buttons stay at the bottom of the screen. */}
      <div data-bottom-bar className={cn(styles.buttons, holding && styles.holding)}>
        <PhotoButtons onPhoto={read} quiet={typing} />
        <Button
          variant="secondary"
          size="large"
          disabled={!ready}
          aria-expanded={typing}
          className={otherWay}
          onClick={() => setTyping(!typing)}
        >
          {t("type")}
        </Button>
      </div>
      <div className={styles.notes}>
        <p className="hidden pointer-coarse:block">{t("tip")}</p>
        <p className="hidden pointer-fine:block">{t("drop")}</p>
        <PhotoPrivacy readers={readers} />
      </div>
      {typing ? (
        <div data-typing className={styles.paper}>
          <LabelForm focus />
        </div>
      ) : null}
    </>
  );
}
