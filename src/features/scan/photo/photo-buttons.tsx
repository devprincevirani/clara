import { Camera, Image as ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { PhotoButton } from "./photo-button";

/** On a small phone the other ways are words below the one wide button. */
export const otherWay =
  "pointer-coarse:max-sm:min-h-touch pointer-coarse:max-sm:ring-0 pointer-coarse:max-sm:underline pointer-coarse:max-sm:decoration-control pointer-coarse:max-sm:decoration-2 pointer-coarse:max-sm:underline-offset-6";

type PhotoButtonsProps = {
  onPhoto: (photo: File) => void;
  /** Another button on the screen is the filled one now. */
  quiet?: boolean;
};

/** A phone can open its camera at once. A computer has only the second button. */
export function PhotoButtons({ onPhoto, quiet = false }: PhotoButtonsProps) {
  const t = useTranslations("photo");
  const variant = quiet ? "secondary" : "primary";

  return (
    <>
      <PhotoButton
        camera
        variant={variant}
        size="large"
        onPhoto={onPhoto}
        className="hidden pointer-coarse:inline-flex max-sm:col-span-2"
      >
        <Camera aria-hidden className="size-6 shrink-0" />
        {t("take")}
      </PhotoButton>
      <PhotoButton
        variant={variant}
        size="large"
        onPhoto={onPhoto}
        className={cn(
          "pointer-coarse:bg-transparent pointer-coarse:text-ink pointer-coarse:ring-2 pointer-coarse:ring-current pointer-coarse:ring-inset pointer-coarse:hover:bg-control/16 pointer-coarse:active:bg-control/16",
          otherWay,
        )}
      >
        <ImageIcon
          aria-hidden
          className="hidden size-6 shrink-0 sm:pointer-coarse:block"
        />
        {t("choose")}
      </PhotoButton>
    </>
  );
}
