import { Camera, Image as ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { PhotoButton } from "./photo-button";

/**
 * A phone can open its camera at once. A computer has only the second button.
 * On a small phone that one is only a picture, so that all ways fit in a row.
 */
export function PhotoButtons({ onPhoto }: { onPhoto: (photo: File) => void }) {
  const t = useTranslations("photo");

  return (
    <>
      <PhotoButton
        camera
        size="large"
        onPhoto={onPhoto}
        className="hidden pointer-coarse:inline-flex"
      >
        <Camera aria-hidden className="hidden size-6 sm:block" />
        {t("take")}
      </PhotoButton>
      <PhotoButton
        size="large"
        onPhoto={onPhoto}
        className="pointer-coarse:bg-transparent pointer-coarse:text-ink pointer-coarse:ring-2 pointer-coarse:ring-current pointer-coarse:ring-inset pointer-coarse:hover:bg-control/16 pointer-coarse:active:bg-control/16"
      >
        <ImageIcon aria-hidden className="hidden size-6 shrink-0 pointer-coarse:block" />
        <span className="pointer-coarse:max-sm:sr-only">{t("choose")}</span>
      </PhotoButton>
    </>
  );
}
